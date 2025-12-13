"use server";

import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { z } from "zod";
import sharp from "sharp";
import pgConnect from "@/lib/pgConnect";
import { encode } from "blurhash";
import { File } from "buffer";
import logger from "@/lib/logger";
import { Readable } from "stream";
import handleValidationError from "@/lib/handleValidationError";
import resetFields from "@/lib/resetFields";
import { analyzeImageForModeration } from "@/lib/rekognitionControl";
import { PoolClient } from "pg";
import CheckAuth from "@/lib/types/CheckAuth";

type CroppedAreaPixels = {
  width: number;
  height: number;
  x: number;
  y: number;
};

async function uploadBanner(
  file: Buffer,
  bannerCrop: CroppedAreaPixels,
  bannerUuid: string,
  s3client: S3Client,
  user: CheckAuth,
  client: PoolClient,
) {
  const fileBuffer = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({
      left: bannerCrop.x,
      top: bannerCrop.y,
      width: bannerCrop.width,
      height: bannerCrop.height,
    })
    .resize({ width: 3000, height: 1200, fit: "cover" })
    .toBuffer();

  const fileBufferForHash = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({
      left: bannerCrop.x,
      top: bannerCrop.y,
      width: bannerCrop.width,
      height: bannerCrop.height,
    })
    .resize({ width: 750, height: 300, fit: "cover" })
    .raw()
    .ensureAlpha()
    .toBuffer();

  const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);
  const blurHash = encode(uint8ClampedArray, 750, 300, 4, 4);

  const inappropriateDetected = await analyzeImageForModeration(fileBuffer);

  const rekognitionIgnore = (
    await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].rekognition_ignore;

  if (!rekognitionIgnore && inappropriateDetected) {
    logger.info(`${user.username} | nsfw_error`);
    throw new Error("Error uploading image. Please contact support.");
  }

  const command1 = new PutObjectCommand({
    Bucket: "simpictures-banner",
    Key: `${bannerUuid}.jpg`,
    Body: fileBuffer,
    ContentType: "image/jpeg",
  }); // add to simpictures-media
  await s3client.send(command1);

  const command2 = new DeleteObjectCommand({
    Bucket: "simpictures-temp",
    Key: bannerUuid,
  }); // delete from temp
  await s3client.send(command2);

  const command3 = new DeleteObjectCommand({
    Bucket: "simpictures-banner",
    Key: `${user.banner}.jpg`,
  }); // delete the old banner
  await s3client.send(command3);

  // set banner in database
  await client.query(
    `UPDATE users SET banner = $1, banner_preview_hash = $2 WHERE id = $3`,
    [bannerUuid, blurHash, user.id],
  );
}

async function deleteBanner(s3client: S3Client, user: CheckAuth) {
  await s3client.send(
    new DeleteObjectCommand({
      Bucket: "simpictures-banner",
      Key: `${user.banner}.jpg`,
    }),
  );
}

async function uploadPfp(
  file: Buffer,
  pfpCrop: CroppedAreaPixels,
  pfpUuid: string,
  s3client: S3Client,
  user: CheckAuth,
  client: PoolClient,
) {
  const fileBuffer = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({
      left: pfpCrop.x,
      top: pfpCrop.y,
      width: pfpCrop.width,
      height: pfpCrop.height,
    })
    .resize({ width: 300, height: 300, fit: "cover" })
    .toBuffer();

  const fileBufferForHash = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({
      left: pfpCrop.x,
      top: pfpCrop.y,
      width: pfpCrop.width,
      height: pfpCrop.height,
    })
    .resize({ width: 100, height: 100, fit: "cover" })
    .raw()
    .ensureAlpha()
    .toBuffer();

  const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);
  const blurHash = encode(uint8ClampedArray, 100, 100, 4, 4);

  const inappropriateDetected = await analyzeImageForModeration(fileBuffer);

  const rekognitionIgnore = (
    await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].rekognition_ignore;

  if (!rekognitionIgnore && inappropriateDetected) {
    logger.info(`${user.username} | nsfw_error`);
    throw new Error("Error uploading image. Please contact support.");
  }

  const command1 = new PutObjectCommand({
    Bucket: "simpictures-pfp",
    Key: `${pfpUuid}.jpg`,
    Body: fileBuffer,
    ContentType: "image/jpeg",
  }); // add to simpictures-media
  await s3client.send(command1);

  const command3 = new DeleteObjectCommand({
    Bucket: "simpictures-pfp",
    Key: `${user.pfp}.jpg`,
  }); // delete the old pfp

  await s3client.send(command3);

  // set pfp to newUuid in database

  await client.query(
    `UPDATE users SET pfp = $1, pfp_preview_hash = $2 WHERE id = $3`,
    [pfpUuid, blurHash, user.id],
  );

  const command2 = new DeleteObjectCommand({
    Bucket: "simpictures-temp",
    Key: pfpUuid,
  }); // delete from temp
  await s3client.send(command2);
}

async function deletePfp(
  s3client: S3Client,
  user: CheckAuth,
  client: PoolClient,
) {
  await s3client.send(
    new DeleteObjectCommand({
      Bucket: "simpictures-pfp",
      Key: `${user.pfp}.jpg`,
    }),
  );

  // set pfp to null in the database
  await client.query(
    `UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`,
    [user.id],
  );
}

export async function updateProfile(
  prevState: {
    banner: string;
    pfp: string;
    quickBio: string;
    bio: string;
    homeAirport: string;
    message: string;
    error: string;
  },
  formData: FormData,
  bannerUuid: string | null,
  pfpUuid: string | null,
) {
  let nextState = resetFields(prevState);

  // Convert the S3 object to a Buffer
  const streamToBuffer = async (stream: Readable) => {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.on("error", reject);
      stream.on("end", () => resolve(Buffer.concat(chunks)));
    });
  };

  const client = await pgConnect();

  const user = await internal_checkAuth();

  if (!user || user.status === "unverified" || user.status === "banned") {
    nextState.error = "Not enough permissions for this action";
    return { ...nextState };
  }

  if (
    !process.env.AWS_REGION ||
    !process.env.AWS_ACCESS_KEY_ID ||
    !process.env.AWS_SECRET_ACCESS_KEY
  ) {
    nextState.error = "Unexpected error";
    return { ...nextState };
  }

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  try {
    if (pfpUuid) {
      // Fetch the object from S3
      const command = new GetObjectCommand({
        Bucket: "simpictures-temp",
        Key: pfpUuid,
      });

      const s3Object = await s3client.send(command);

      const fileBuffer = await streamToBuffer(s3Object.Body as Readable);

      const pfpImage = new File([fileBuffer as Buffer], pfpUuid, {
        type: s3Object.ContentType,
      });

      const pfpCrop: CroppedAreaPixels = JSON.parse(
        formData.get("pfpCrop") as string,
      );

      const pfpData = z.object({
        pfp: z
          .any()
          .refine(
            (file: File) => file?.size <= 16777216,
            `Max image size is 16MB.`,
          )
          .refine(
            (file: File) =>
              ["image/jpeg", "image/jpg", "image/png"].includes(file?.type),
            "Only .jpg, .jpeg and .png formats are supported.",
          )
          .refine(async (file: File) => {
            const arrayBuffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);

            // JPEG (SOI marker): FF D8
            // PNG (IHDR marker): 89 50 4E 47
            const jpegHeader = [0xff, 0xd8];
            const pngHeader = [0x89, 0x50, 0x4e, 0x47];

            const isJpeg = jpegHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );
            const isPng = pngHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );

            return isJpeg || isPng;
          }, "The file does not match the expected image format."),
      });
      try {
        await pfpData.parseAsync({
          pfp: pfpImage,
        });
        const buffer = Buffer.from(await pfpImage.arrayBuffer());
        const command = new DeleteObjectCommand({
          Bucket: "simpictures-temp",
          Key: pfpUuid,
        }); // delete from temp
        await s3client.send(command);
        await uploadPfp(buffer, pfpCrop, pfpUuid, s3client, user, client);
        logger.info(`${user.username} | profile_pfp_upload`);
      } catch (error: unknown) {
        const command = new DeleteObjectCommand({
          Bucket: "simpictures-temp",
          Key: pfpUuid,
        }); // delete from temp
        await s3client.send(command);
        nextState.pfp = "Error: " + error;
        return { ...nextState };
      }
    }

    const removePfp = formData.get("removePfp") as string;

    if (removePfp === "remove") {
      await deletePfp(s3client, user, client);
    }

    const bannerMode = formData.get("bannerMode") as string;
    const bannerColor = formData.get("bannerColor") as string;

    if (bannerMode === "image" && bannerUuid) {
      // Fetch the object from S3
      const command = new GetObjectCommand({
        Bucket: "simpictures-temp",
        Key: bannerUuid,
      });
      const s3Object = await s3client.send(command);
      const fileBuffer = await streamToBuffer(s3Object.Body as Readable);
      const bannerImage = new File([fileBuffer as Buffer], bannerUuid, {
        type: s3Object.ContentType,
      });
      const bannerData = z.object({
        banner: z
          .any()
          .refine(
            (file: File) => file?.size <= 16777216,
            `Max image size is 16MB.`,
          )
          .refine(
            (file: File) =>
              ["image/jpeg", "image/jpg", "image/png"].includes(file?.type),
            "Only .jpg, .jpeg and .png formats are supported.",
          )
          .refine(async (file: File) => {
            const arrayBuffer = await file.arrayBuffer();
            const uint8Array = new Uint8Array(arrayBuffer);

            // JPEG (SOI marker): FF D8
            // PNG (IHDR marker): 89 50 4E 47
            const jpegHeader = [0xff, 0xd8];
            const pngHeader = [0x89, 0x50, 0x4e, 0x47];

            const isJpeg = jpegHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );
            const isPng = pngHeader.every(
              (byte, index) => uint8Array[index] === byte,
            );

            return isJpeg || isPng;
          }, "The file does not match the expected image format."),
      });
      try {
        await bannerData.parseAsync({
          banner: bannerImage,
        });
      } catch (error) {
        const command = new DeleteObjectCommand({
          Bucket: "simpictures-temp",
          Key: bannerUuid,
        }); // delete from temp
        await s3client.send(command);
        nextState = handleValidationError(error, nextState);
        return { ...nextState };
      }
      const bannerCrop = JSON.parse(formData.get("bannerCrop") as string);
      const buffer = Buffer.from(await bannerImage.arrayBuffer());
      await uploadBanner(
        buffer,
        bannerCrop,
        bannerUuid,
        s3client,
        user,
        client,
      );
      logger.info(`${user.username} | profile_banner_upload`);
    } else if (bannerMode === "color" && bannerColor !== user.banner) {
      await deleteBanner(s3client, user);
      await client.query(
        `UPDATE users SET banner = $1, banner_preview_hash = null WHERE id = $2`,
        [bannerColor, user.id],
      );
    }

    const quickBio: string = (formData.get("quickBio") as string) ?? "";

    const bio: string = (formData.get("bio") as string) ?? "";

    const homeAirport: number | null = formData.get("homeAirport")
      ? Number(formData.get("homeAirport"))
      : null;

    const Data = z.object({
      quickBio: z
        .string()
        .max(50, { message: "Quick bio must be 50 or less characters long" }),
      bio: z
        .string()
        .max(500, { message: "Bio must 500 or less characters long" }),
      homeAirport: z.number().nullable(),
    });

    // parsing fields to make sure they are right

    try {
      Data.parse({
        quickBio: quickBio,
        bio: bio,
        homeAirport: homeAirport,
      });
    } catch (error) {
      nextState = handleValidationError(error, nextState);
      return { ...nextState };
    }

    // saving to database

    await client.query(
      `UPDATE users SET quick_bio = $1, bio = $2, home_airport_id = $3, last_modified = now() WHERE id = $4`,
      [quickBio, bio, homeAirport, user.id],
    );

    logger.info(`${user.username} | profile_update`);
    // If validation succeeds, set the result to "success"
    nextState.message = "Successfully updated profile";
    return { ...nextState };
  } catch (err: unknown) {
    console.log(err);
    nextState.error = "Unexpected error";
    return { ...nextState };
  }
}
