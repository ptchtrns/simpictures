import "server-only";
import sharp from "sharp";
import { analyzeImageForModeration } from "./rekognitionControl";
import { encode } from "blurhash";

export type CroppedAreaPixels = {
    width: number;
    height: number;
    x: number;
    y: number;
};

export type Size = {
    width: number;
    height: number;
}

export default async function processImage(
  file: Buffer,
  crop: CroppedAreaPixels,
  size: Size,
  hashSize: Size,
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

    const inappropriateDetected = await analyzeImageForModeration(fileBuffer);

    return { fileBuffer, blurHash, inappropriateDetected };
}
