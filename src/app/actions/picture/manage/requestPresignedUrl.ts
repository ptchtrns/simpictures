"use server"

import pgConnect from "@/lib/pgConnect"
import { checkAuth } from "../../auth/checkAuth"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post"
import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3"
import { v4 as uuidv4 } from "uuid";

/**
 * Generate and return image uuid name and with presignedurl
 * @returns 
 */

export async function requestPresignedUrl (forPicture: "picture" | "pfp" | "banner", imageMimeType: string): Promise<string> {
  const returnState: {
    uuid: null | string;
    presignedUrl: null | string;
    fields: null | string;
  } = { uuid: null, presignedUrl: null, fields: null }

  console.log(imageMimeType)

  const user: any = await checkAuth()

  if(!user || (user.status === "unverified" || user.status === "blocked")) return JSON.stringify(returnState)

  const client = await pgConnect()

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);   // Set to the start of today's day (midnight)

  const current = (await client.query(`
    SELECT COUNT(*)
    FROM upload_log
    WHERE user_id = $1
    AND created_at >= $2
    AND created_at <= NOW();
    `, [user.id,startOfDay])).rows[0]["count"]

  if(current > 15) return JSON.stringify(returnState)

  await client.query(`INSERT INTO upload_log (user_id) VALUES ($1)`, [user.id])

  if(!process.env.AWS_S3_REGION || !process.env.AWS_S3_ACCESS_KEY_ID || !process.env.AWS_S3_SECRET_ACCESS_KEY){
    return JSON.stringify(returnState)
  }

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_S3_REGION,
    credentials: {
      accessKeyId: process.env.AWS_S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY
    }
  })

  const image = uuidv4();

  const conditions: any = [
    { bucket: 'simpictures-temp' }, // Bucket name
    { key: image }, // Object key
    ["content-length-range", 1024, 16 * 1024 * 1024], // File size limit (1KB to 16MB)
    ["starts-with", "$Content-Type", "image/"], // Ensure Content-Type starts with "image/"
  ];

  const { url, fields } = await createPresignedPost(s3client, {
    Bucket: 'simpictures-temp',
    Key: image,
    Conditions: conditions,
    Fields: {
      "Content-Type": imageMimeType, // Replace with the actual MIME type
    },
    Expires: 120, // Expiration time in seconds
  });

  returnState.uuid = image
  returnState.presignedUrl = url
  returnState.fields = JSON.stringify(fields)

  return JSON.stringify(returnState)
}