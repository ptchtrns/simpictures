"use server";

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { z } from "zod";
import pgConnect from "@/lib/pgConnect";
import { File } from "buffer";
import logger from "@/lib/logger";
import handleValidationError from "@/lib/handleValidationError";
import { PoolClient } from "pg";
import CheckAuth from "@/lib/types/CheckAuth";
import { createErrorResponse, createResponse } from "@/lib/createResponse";
import { s3Delete, s3Get, s3Upload } from "@/lib/imageProcessing/s3Operations";
import processImage from "@/lib/imageProcessing/processImage";

async function uploadBanner(
  file: Buffer,
  bannerCrop: CroppedAreaPixels,
  bannerUuid: string,
  user: CheckAuth,
  client: PoolClient,
) {
  const { fileBuffer, blurHash, inappropriateDetected } = await processImage(
    file,
    bannerCrop,
    {
      width: 3000,
      height: 1200,
    },
    {
      width: 750,
      height: 300,
    },
  );

  const rekognitionIgnore = (
    await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].rekognition_ignore;

  if (!rekognitionIgnore && inappropriateDetected) {
    logger.info(`${user.username} | nsfw_error`);
    throw new Error("Error uploading image. Please contact support.");
  }

  await s3Upload("simpictures-banner", `${bannerUuid}.jpg`, fileBuffer, "image/jpeg");

  await s3Delete("simpictures-temp", bannerUuid);

  await s3Delete("simpictures-banner", `${user.banner}.jpg`);

  // set banner in database
  await client.query(
    `UPDATE users SET banner = $1, banner_preview_hash = $2 WHERE id = $3`,
    [bannerUuid, blurHash, user.id],
  );
}

async function uploadPfp(
  file: Buffer,
  pfpCrop: CroppedAreaPixels,
  pfpUuid: string,
  user: CheckAuth,
  client: PoolClient,
) {
  const { fileBuffer, blurHash, inappropriateDetected } = await processImage(
    file,
    pfpCrop,
    {
      width: 300,
      height: 300,
    },
    {
      width: 100,
      height: 100,
    },
  );

  const rekognitionIgnore = (
    await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].rekognition_ignore;

  if (!rekognitionIgnore && inappropriateDetected) {
    logger.info(`${user.username} | nsfw_error`);
    throw new Error("Error uploading image. Please contact support.");
  }

  await s3Upload("simpictures-pfp", `${pfpUuid}.jpg`, fileBuffer, "image/jpeg");

  await s3Delete("simpictures-pfp", `${user.pfp}.jpg`);

  // set pfp to newUuid in database
  await client.query(
    `UPDATE users SET pfp = $1, pfp_preview_hash = $2 WHERE id = $3`,
    [pfpUuid, blurHash, user.id],
  );

  await s3Delete("simpictures-temp", pfpUuid);
}

export type CroppedAreaPixels = {
  width: number;
  height: number;
  x: number;
  y: number;
};

const CroppedAreaPixelsSchema = z
  .object({
    width: z.number().positive(),
    height: z.number().positive(),
    x: z.number().nonnegative(),
    y: z.number().nonnegative(),
  });

export type UpdateProfilePayload = {
  pfpUuid?: string;
  pfpCrop?: CroppedAreaPixels;
  removePfp?: boolean;
  bannerUuid?: string;
  bannerMode?: "image" | "color";
  bannerCrop?: CroppedAreaPixels;
  bannerColor?: string;
  quickBio: string;
  bio: string;
  homeAirportId: number | null;
};

export type UpdateProfileFormInputs = {
  pfp: string;
  banner: string;
  quickBio: string;
  bio: string;
  homeAirportId: string;
}

export async function updateProfile(
  payload: UpdateProfilePayload,
) {
  const {
    pfpUuid,
    pfpCrop,
    removePfp,
    bannerUuid,
    bannerMode,
    bannerCrop,
    bannerColor,
    quickBio,
    bio,
    homeAirportId,
  } = payload;
  const client = await pgConnect();
  const user = await internal_checkAuth();

  if (!user || user.status === "unverified" || user.status === "banned") {
    return createErrorResponse("Not enough permissions for this action");
  }

  try {
    if (pfpUuid) {
      const { buffer: fileBuffer, s3Object } = await s3Get("simpictures-temp", pfpUuid);

      const pfpImage = new File([fileBuffer as Buffer], pfpUuid, {
        type: s3Object.ContentType,
      });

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
          pfpCrop: CroppedAreaPixelsSchema,
      });

      const pfpParse = await pfpData.safeParseAsync({
        pfp: pfpImage,
        pfpCrop: pfpCrop,
      });
      const buffer = Buffer.from(await pfpImage.arrayBuffer());
      await s3Delete("simpictures-temp", pfpUuid);
      if (!pfpParse.success) {
        return createErrorResponse("Error uploading profile picture");
      }
      await uploadPfp(buffer, pfpParse.data.pfpCrop, pfpUuid, user, client);
      logger.info(`${user.username} | profile_pfp_upload`);
    }

    if (removePfp) {
      // Remove image from database
      await s3Delete("simpictures-pfp", `${user.pfp}.jpg`);

      // set pfp to null in the database
      await client.query(
        `UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`,
        [user.id],
      );
    }

    if (bannerMode === "image" && bannerUuid) {
      const { buffer: fileBuffer, s3Object } = await s3Get("simpictures-temp", bannerUuid);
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
        bannerCrop: CroppedAreaPixelsSchema,
      });
      const bannerParse = await bannerData.safeParseAsync({
        banner: bannerImage,
        bannerCrop: bannerCrop
      });
      if (!bannerParse.success) {
        await s3Delete("simpictures-temp", bannerUuid);
        return createErrorResponse("Error occured when uploading banner image");
      }
      const buffer = Buffer.from(await bannerImage.arrayBuffer());
      await uploadBanner(
        buffer,
        bannerParse.data.bannerCrop,
        bannerUuid,
        user,
        client,
      );
      logger.info(`${user.username} | profile_banner_upload`);
    } else if (bannerMode === "color" && bannerColor !== user.banner) {
      await s3Delete("simpictures-banner", `${user.banner}.jpg`);
      await client.query(
        `UPDATE users SET banner = $1, banner_preview_hash = null WHERE id = $2`,
        [bannerColor, user.id],
      );
    }

    const Data = z.object({
      quickBio: z
        .string()
        .max(50, { message: "Quick bio must be 50 or less characters long" }),
      bio: z
        .string()
        .max(500, { message: "Bio must 500 or less characters long" }),
      homeAirport: z.number().nullable(),
    });

    const parseResult = Data.safeParse({
      quickBio: quickBio,
      bio: bio,
      homeAirport: homeAirportId,
    });

    if(!parseResult.success) {
      return createErrorResponse(undefined, handleValidationError(parseResult.error, {} as UpdateProfileFormInputs));
    }

    // saving to database
    await client.query(
      `UPDATE users SET quick_bio = $1, bio = $2, home_airport_id = $3, last_modified = now() WHERE id = $4`,
      [quickBio, bio, homeAirportId, user.id],
    );

    logger.info(`${user.username} | profile_update`);
    return createResponse(undefined, "Successfully updated profile");
  } catch (err: unknown) {
    console.log(err);
    return createErrorResponse("Unexpected error");
  }
}
