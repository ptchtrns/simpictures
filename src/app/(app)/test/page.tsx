import pgConnect from "@/lib/pgConnect"
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3"
import sharp from "sharp"
import {promises as fs} from "fs"
import { imageSizes } from "@/lib/imageSizes"
import { encode } from "blurhash"

export default function Page() {
  async function addWatermark(formData: FormData) {
    "use server"
    const client = await pgConnect()
    const uuid = formData.get("uuid")
    const picture = (await client.query(`
        SELECT id, image, aspect_ratio FROM pictures WHERE image = $1
      `, [uuid])).rows[0]

    const newSizes = imageSizes(picture.aspect_ratio)

    const watermarkFile = await fs.readFile(process.cwd() + '/src/lib/watermark.png')

    // Load the watermark image
    const watermark = await sharp(watermarkFile).metadata();

    // Define the desired proportion of the image that the watermark should occupy
    const watermarkProportion = 0.1; // 10% of the image width

    if (!watermark.width || !watermark.height) {
      throw new Error('Watermark image dimensions could not be determined.');
    }

    // Calculate the new size for the watermark
    const watermarkWidth = newSizes.width * watermarkProportion;
    const watermarkHeight = watermarkWidth * (watermark.height / watermark.width);

    // Resize the watermark
    const resizedWatermark = await sharp(watermarkFile)
      .resize({ width: Math.round(watermarkWidth), height: Math.round(watermarkHeight) })
      .toBuffer();

    const imgResponse = await fetch(`https://d1ikoftgz8tdc3.cloudfront.net/${uuid}.jpg`);
    
      if (!imgResponse.ok) {
        throw new Error(`Failed to fetch image, status ${imgResponse.status}`);
      }
      
      const arrayBuffer = await imgResponse.arrayBuffer();
      const imageBuffer = Buffer.from(arrayBuffer);

    const fileBufferForHash = await sharp(imageBuffer)
      .composite([{
        input: resizedWatermark,
        gravity: 'southeast',
      }])
      .raw()
      .ensureAlpha()
      .toBuffer();

    const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);

    const blurHash = encode(uint8ClampedArray, newSizes.width, newSizes.height, 4, 4)

    const fileBufferFullPicture = await sharp(imageBuffer)
      .composite([{
        input: resizedWatermark,
        gravity: 'southeast',
      }])
      .toBuffer();

    if(!process.env.AWS_S3_REGION || !process.env.AWS_S3_ACCESS_KEY_ID || !process.env.AWS_S3_SECRET_ACCESS_KEY){
      return console.log("aws s3 client problem i think")
    }

    const s3client: S3Client = new S3Client({
      region: process.env.AWS_S3_REGION,
      credentials: {
        accessKeyId: process.env.AWS_S3_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY
      }
    })
  
    const putParams = {
      Bucket: "simpictures-media",
      Key: `${uuid}.jpg`,
      Body: fileBufferFullPicture,
      ContentType: "image/jpeg"
    }
  
    const putCommand = new PutObjectCommand(putParams)
    await s3client.send(putCommand)

    await client.query(`
      UPDATE pictures SET preview_hash = $1 WHERE image = $2
      `, [blurHash,uuid])
  }
  return(
    <>
      <form action={addWatermark}>
        <input type="text" name="uuid" />
        <button type="submit">Submit</button>
      </form>
    </>
  )
}