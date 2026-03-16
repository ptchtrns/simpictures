import "server-only";
import sharp from "sharp";
import { analyzeImageForModeration } from "./rekognitionControl";
import { encode } from "blurhash";
import { Area } from "react-easy-crop";

export type Size = {
    width: number;
    height: number;
}

type ModerationContext = {
  userId: number;
  username: string;
  ip: string;
  location: string;
  platform?: string;
};

export default async function processImage(
  file: Buffer,
  crop: Area,
  size: Size,
  hashSize: Size,
  context: ModerationContext,
) {
    const fileBuffer = await sharp(file)
        .rotate()
        .jpeg()
        .extract({
        left: crop.x,
        top: crop.y,
        width: crop.width,
        height: crop.height,
        })
        .resize({ width: size.width, height: size.height, fit: "cover" })
        .toBuffer();

    const fileBufferForHash = await sharp(file)
        .rotate()
        .jpeg()
        .extract({
        left: crop.x,
        top: crop.y,
        width: crop.width,
        height: crop.height,
        })
        .resize({ width: hashSize.width, height: hashSize.height, fit: "cover" })
        .raw()
        .ensureAlpha()
        .toBuffer();

    const blurHash = encode(new Uint8ClampedArray(fileBufferForHash), hashSize.width, hashSize.height, 4, 4);

    const inappropriateDetected = await analyzeImageForModeration(fileBuffer, context);

    return { fileBuffer, blurHash, inappropriateDetected };
}
