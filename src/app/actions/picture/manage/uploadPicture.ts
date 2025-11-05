"use server";

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import sharp from "sharp";
import getDistanceBetweenAirports from "../../../../lib/distance";
import { encode } from "blurhash";
import { UploadPictureData } from "@/app/types/forms/upload";
import resetFields from "@/lib/resetFields";
import { z } from "zod";
import uploadLimit from "./uploadLimit";
import { imageSizes } from "@/lib/imageSizes";
import pgConnect from "@/lib/pgConnect";
import logger from "@/lib/logger";
import { Readable } from "stream";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import handleValidationError from "@/lib/handleValidationError";
import { analyzeImageForModeration } from "@/lib/rekognitionControl";
import getAccentColor from "@/lib/getAccentColor";
import discordLogger from "@/lib/discordLogger";
import axios from "axios";

type CroppedAreaPixels = {
  width: number;
  height: number;
  x: number;
  y: number;
};

export async function uploadPicture(
  prevState: UploadPictureData,
  formData: FormData,
  uuid: string,
): Promise<UploadPictureData> {
  let newState = resetFields(prevState);

  const user = await internal_checkAuth();

  const client = await pgConnect();

  if (!user || user.status === "unverified" || user.status === "banned") {
    newState.message = "User not authenticated";
    return { ...newState };
  }

  if (
    !process.env.AWS_REGION ||
    !process.env.AWS_ACCESS_KEY_ID ||
    !process.env.AWS_SECRET_ACCESS_KEY
  ) {
    newState.message = "Something went wrong";
    console.log("s3 env key not specified");
    return { ...newState };
  }

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  const removeTempImage = async () => {
    const command = new DeleteObjectCommand({
      Bucket: "simpictures-temp",
      Key: uuid,
    });

    await s3client.send(command);
  };

  const limitCheck = await uploadLimit();

  if (limitCheck.current >= limitCheck.limit) {
    removeTempImage();
    newState.message = "Upload limit exceeded";
    return { ...newState };
  }

  try {
    const flightsim = formData.get("flightsim")
      ? Number(formData.get("flightsim"))
      : null;
    let aircraft: string | number | null = formData.get("aircraft") as string;
    if (typeof aircraft === "string") {
      aircraft = aircraft.startsWith("Custom: ")
        ? aircraft.substring("Custom: ".length)
        : Number(aircraft);
    } else {
      aircraft = null;
    }
    const aircraftReg = formData.get("aircraftReg");
    const airlineType = formData.get("airlineType");
    let airline: string | number | null =
      airlineType === "withAirline"
        ? (formData.get("airline") as string)
        : null;
    if (typeof airline === "string") {
      airline = airline.startsWith("Custom: ")
        ? airline.substring("Custom: ".length)
        : Number(airline);
    } else {
      airline = null;
    }
    const departure: number | null = formData.get("departure")
      ? Number(formData.get("departure"))
      : null;
    const arrival: number | null = formData.get("arrival")
      ? Number(formData.get("arrival"))
      : null;
    const flightNumber = formData.get("flightNumber");
    const callsign = formData.get("callsign");
    const flightTime =
      formData.get("flightTime") !== "" ? formData.get("flightTime") : "0000";
    const locationPrefix = formData.get("locationPrefix");
    const locationAirport: number | null = formData.get("locationAirport")
      ? Number(formData.get("locationAirport"))
      : null;
    const locationString = formData.get("locationString") ?? "";
    const addons: (number | string)[] = (formData.getAll("addons") as string[])
      .filter((addon) => addon)
      .map((addon) => {
        return addon.startsWith("Custom: ")
          ? addon.substring("Custom: ".length)
          : Number(addon);
      });
    const description = formData.get("description");
    const license = (formData.get("license") as string) || "";
    const agree = formData.get("agree") ? true : false;

    const Data = z.object({
      flightsim: z.number(),
      aircraft: z.union([
        z
          .string({ required_error: "Name is required" })
          .min(2, {
            message: "Aircraft should be at least two characters long",
          })
          .max(100, {
            message: "Aircraft must be 100 or less characters long",
          }),
        z.number(),
      ]),
      aircraftReg: z.string().max(8, {
        message:
          "Aircraft registration number must be 8 or less characters long",
      }),
      airlineType: z.enum(["withoutAirline", "withAirline"]),
      airline: z.union([
        z
          .string()
          .min(2, { message: "Airline should be at least two characters long" })
          .max(100, { message: "Airline must be 100 or less characters long" })
          .nullable(),
        z.number(),
      ]),
      departure: z.number().nullable(),
      arrival: z.number().nullable(),
      flightNumber: z.string().max(8, {
        message: "Flight number must be 200 or less characters long",
      }),
      callsign: z
        .string()
        .max(8, { message: "Callsign must be 200 or less characters long" }),
      flightTime: z.string().regex(/^[0-9]{4}$/, {
        message: "Block time must be exactly 4 digits long (0-9)",
      }),
      locationPrefix: z.enum(
        [
          "ramp",
          "pushback",
          "taxi",
          "takeOff",
          "landing",
          "goAround",
          "approach",
          "climb",
          "descend",
          "cruise",
        ],
        { message: "Location prefix is incorrect" },
      ),
      locationAirport: z.number().nullish(),
      locationString: z
        .string()
        .max(100, { message: "Location must be 100 or less characters long" })
        .nullish(),
      addons: z.array(
        z.union([
          z
            .string()
            .min(2, { message: "Addon name must be 2 or more characters long" })
            .max(100, {
              message: "Addon name must be 100 or less characters long",
            }),
          z.number(),
        ]),
      ),
      description: z.string().max(1000, {
        message: "Description must be 1000 or less characters long",
      }),
      license: z.enum(["All Rights Reserved", "Creative Commons BY-ND 4.0"], {
        message: "Please choose a license",
      }),
      agree: z.literal(true, {
        errorMap: () => ({ message: "You must check this checkbox" }),
      }),
      uuid: z.string().uuid(),
    });

    try {
      Data.parse({
        flightsim: flightsim,
        aircraft: aircraft,
        aircraftReg: aircraftReg,
        airlineType: airlineType,
        airline: airline,
        departure: departure,
        arrival: arrival,
        flightNumber: flightNumber,
        callsign: callsign,
        flightTime: flightTime,
        locationPrefix: locationPrefix,
        locationAirport: locationAirport,
        locationString: locationString,
        addons: addons,
        description: description,
        license: license,
        agree: agree,
        uuid: uuid,
      });
    } catch (error) {
      removeTempImage();
      newState = handleValidationError(error, newState);
      return { ...newState };
    }

    if (locationPrefix === "cruise" && !locationString) {
      removeTempImage();
      newState.locationString = "Location is required";
      return { ...newState };
    }

    if (locationPrefix !== "cruise" && !locationAirport) {
      removeTempImage();
      newState.locationAirport = "Location is required";
      return { ...newState };
    }

    if ((departure && !arrival) || (!departure && arrival)) {
      removeTempImage();
      newState.departure =
        "Both departure and arrival must be provided together or neither should be present.";
      newState.arrival =
        "Both departure and arrival must be provided together or neither should be present.";
      return { ...newState };
    }

    const distance: number =
      departure && arrival
        ? await getDistanceBetweenAirports(departure, arrival)
        : 0;

    // Fetch the object from S3
    const command = new GetObjectCommand({
      Bucket: "simpictures-temp",
      Key: uuid,
    });

    const s3Object = await s3client.send(command);

    // Convert the S3 object to a Buffer
    const streamToBuffer = async (stream: Readable) => {
      return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        stream.on("data", (chunk: Buffer) => chunks.push(chunk));
        stream.on("error", reject);
        stream.on("end", () => resolve(Buffer.concat(chunks)));
      });
    };

    const fileBuffer = (await streamToBuffer(
      s3Object.Body as Readable,
    )) as Buffer;

    // If working in a Node.js environment, create a File-like object using node-fetch
    const file = new File([new Uint8Array(fileBuffer)], uuid, {
      type: s3Object.ContentType,
    });

    const fileData = z.object({
      picture: z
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
      await fileData.parseAsync({
        picture: file,
      });
    } catch (error) {
      removeTempImage();
      newState = handleValidationError(error, newState);
      return { ...newState };
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const crop = formData.get("crop") as string;

    const parsedCrop: CroppedAreaPixels = JSON.parse(crop as string);

    const ratio = formData.get("ratio") as string;

    if (!ratio) {
      removeTempImage();
      newState.message = "No ratio specified";
      return { ...newState };
    }

    const parsedRatio = () => {
      // return ratio in readable format
      switch (ratio) {
        case "2.3703703703703702": // 64/27, or simply 21/9
          return "64/27";
        case "1.7777777777777777": // 16/9
          return "16/9";
        case "1.6": // 16/10
          return "16/10";
        case "1.5": // 3/2
          return "3/2";
        default:
          return null;
      }
    };

    const parsedRatioValue = parsedRatio();

    if (!parsedRatioValue) {
      removeTempImage();
      newState.message = "No correct ratio specified";
      return { ...newState };
    }

    if (!crop) {
      removeTempImage();
      newState.message = "No crop specified";
      return { ...newState };
    }

    const newSizes = imageSizes(ratio).full;

    const watermarkFileResponse = await fetch(
      `https://d1ikoftgz8tdc3.cloudfront.net/__watermark.png`,
    );

    if (!watermarkFileResponse.ok) {
      throw new Error(`Failed to fetch watermark`);
    }

    const watermarkFileBuffer = await watermarkFileResponse.arrayBuffer();

    // Load the watermark image
    const watermark = await sharp(watermarkFileBuffer).metadata();

    // Define the desired proportion of the image that the watermark should occupy
    const watermarkProportion = 0.1; // 10% of the image width

    if (!watermark.width || !watermark.height) {
      throw new Error("Watermark image dimensions could not be determined.");
    }

    // Calculate the new size for the watermark
    const watermarkWidth = newSizes.width * watermarkProportion;
    const watermarkHeight =
      watermarkWidth * (watermark.height / watermark.width);

    // Resize and cache the watermark
    const resizedWatermark = await sharp(watermarkFileBuffer)
      .resize({
        width: Math.round(watermarkWidth),
        height: Math.round(watermarkHeight),
      })
      .toBuffer();

    // Define common image processing steps
    const processedImage = sharp(buffer)
      .rotate() // remove metadata
      .extract({
        left: parsedCrop.x,
        top: parsedCrop.y,
        width: parsedCrop.width,
        height: parsedCrop.height,
      })
      .resize({ width: newSizes.width, height: newSizes.height, fit: "cover" })
      .composite([{ input: resizedWatermark, gravity: "southeast" }])
      .jpeg({ quality: 100 }); // convert to jpg

    // Create fileBufferForHash and fileBufferFullPicture in parallel
    const [fileBufferForHash, fileBufferFullPicture] = await Promise.all([
      processedImage
        .clone()
        .resize({
          width: newSizes.width / 4,
          height: newSizes.height / 4,
          fit: "cover",
        })
        .raw()
        .ensureAlpha()
        .toBuffer(),
      processedImage.toBuffer(),
      s3client.send(
        new DeleteObjectCommand({
          Bucket: "simpictures-temp",
          Key: uuid,
        }),
      ),
    ]);

    const inappropriateDetected = await analyzeImageForModeration(
      fileBufferFullPicture,
    );

    const rekognitionIgnore = (
      await client.query(`SELECT rekognition_ignore FROM users WHERE id = $1`, [
        user.id,
      ])
    ).rows[0].rekognition_ignore;

    if (!rekognitionIgnore && inappropriateDetected) {
      logger.info(`${user.username} | nsfw_error`);
      newState.message = "Picture upload error, please contact support.";
      return { ...newState };
    }

    const accentColor = await getAccentColor(fileBufferFullPicture);

    // Create uint8ClampedArray and blurHash
    const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);
    const blurHash = encode(
      uint8ClampedArray,
      newSizes.width / 4,
      newSizes.height / 4,
      4,
      4,
    );

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [s3Result, queryResult] = await Promise.all([
      s3client.send(
        new PutObjectCommand({
          Bucket: "simpictures-media",
          Key: `${uuid}.jpg`,
          Body: fileBufferFullPicture,
          ContentType: "image/jpeg",
        }),
      ), // add to simpictures-media
      client.query(
        `
        INSERT INTO pictures (
            user_id,
            aspect_ratio,
            preview_hash,
            usage_outside,
            flightsim_id,
            callsign,
            location_string,
            location_airport_id,
            location_prefix,
            airline_id,
            airline_string,
            aircraft_id,
            aircraft_string,
            aircraft_registration,
            flight_time,
            flight_distance,
            flight_number,
            departure_airport_id,
            arrival_airport_id,
            image,
            description,
            is_published,
            inappropriate_detected,
            accent_color
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)
          RETURNING id, preview_uuid
        `,
        [
          user.id,
          parsedRatioValue,
          blurHash,
          license === "Creative Commons BY-ND 4.0",
          flightsim,
          callsign,
          locationPrefix === "cruise" ? locationString : null,
          locationPrefix !== "cruise" ? locationAirport : null,
          locationPrefix,
          typeof airline === "number" ? airline : null,
          typeof airline === "string" ? airline : null,
          typeof aircraft === "number" ? aircraft : null,
          typeof aircraft === "string" ? aircraft : null,
          aircraftReg,
          flightTime,
          distance,
          flightNumber,
          departure,
          arrival,
          uuid,
          description,
          false, // is_published
          inappropriateDetected,
          accentColor,
        ],
      ),
    ]);

    for (const addon of addons) {
      if (typeof addon === "string")
        await client.query(
          `INSERT INTO addons_pictures_relations (picture_id, addon_string) VALUES ($1, $2)`,
          [queryResult.rows[0]["id"], addon],
        );
      if (typeof addon === "number")
        await client.query(
          `INSERT INTO addons_pictures_relations (picture_id, addon_id) VALUES ($1, $2)`,
          [queryResult.rows[0]["id"], addon],
        );
    }

    logger.info(`${user.username} | picture_submit`);

    await discordLogger(
      "New submission",
      `[${user.username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}) submitted a picture`,
    );

    // Add submission to queue channel in discord
    await axios
      .post(
        `${process.env.BACKEND_BASE_URL}/discord/queue?id=${queryResult.rows[0]["id"]}`,
        null,
        {
          headers: {
            "X-API-KEY": process.env.BACKEND_INTERNAL_API_KEY,
          },
        },
      )
      .then((response) => {
        console.log("Success:", response.data);
      })
      .catch((error) => {
        console.error("Error:", error);
      });

    newState.preview_uuid = queryResult.rows[0]["preview_uuid"];
    newState.message = "OK";

    return { ...newState };
  } catch (err: unknown) {
    removeTempImage();
    newState.message = "Unexpected error: " + err;
    return { ...newState };
  }
}
