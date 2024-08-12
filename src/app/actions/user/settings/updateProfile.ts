"use server"

import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3"
import { checkAuth } from "../../auth/checkAuth"
import { v4 as uuidv4 } from "uuid";
import { z, ZodError } from "zod"
import sharp from "sharp"
import pgConnect from "@/lib/pgConnect"
import { encode } from "blurhash";
import { File } from "buffer";
import logger from "@/lib/logger";
import { Readable } from "stream";

async function uploadBanner(file: any, fileName: string, bannerCrop: any, bannerUuid: string){

  const user: any = await checkAuth()

  const client = await pgConnect()
  
  if(!user || (user.status === "unverified" || user.status === "blocked")){
    return false;
  }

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

  const fileBuffer = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({ left: bannerCrop.x, top: bannerCrop.y, width: bannerCrop.width, height: bannerCrop.height })
    .resize({ width: 3000, height: 1200, fit: 'cover' })
    .toBuffer();

  const fileBufferForHash = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({ left: bannerCrop.x, top: bannerCrop.y, width: bannerCrop.width, height: bannerCrop.height })
    .resize({ width: 3000, height: 1200, fit: 'cover' })
    .raw()
    .ensureAlpha()
    .toBuffer();

  const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);
  const blurHash = encode(uint8ClampedArray, 3000, 1200, 4, 4)

  const command1 = new PutObjectCommand({
    Bucket: "simpictures-banner",
    Key: `${bannerUuid}.jpg`,
    Body: fileBuffer,
    ContentType: "image/jpeg"
  }) // add to simpictures-media
  await s3client.send(command1)

  const command2 = new DeleteObjectCommand({
    Bucket: 'simpictures-temp',
    Key: bannerUuid,
  }); // delete from temp
  await s3client.send(command2);

  const command3 = new DeleteObjectCommand({
    Bucket: 'simpictures-banner',
    Key: `${user.banner}.jpg`,
  }); // delete the old pfp
  await s3client.send(command3);

  // set banner in database
  await client.query(`UPDATE users SET banner = $1, banner_preview_hash = $2 WHERE id = $3`, [bannerUuid,blurHash,user.id])
}

async function deleteBanner(){
  const user: any = await checkAuth()

  const client = await pgConnect()

  if(!user || (user.status === "unverified" || user.status === "blocked")){
    return null
  }

  if(!process.env.AWS_S3_REGION || !process.env.AWS_S3_ACCESS_KEY_ID || !process.env.AWS_S3_SECRET_ACCESS_KEY) return null

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_S3_REGION,
    credentials: {
      accessKeyId: process.env.AWS_S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY
    }
  })

  await s3client.send(
    new DeleteObjectCommand({
        Bucket: "simpictures-banner",
        Key: `${user.banner}.jpg`
      })
  )
}

async function uploadPfp(file: any, fileName: string, pfpCrop: any, pfpUuid: string){
  const user: any = await checkAuth()

  const client = await pgConnect()

  if(!user || (user.status === "unverified" || user.status === "blocked")) return null

  if(!process.env.AWS_S3_REGION || !process.env.AWS_S3_ACCESS_KEY_ID || !process.env.AWS_S3_SECRET_ACCESS_KEY) return null

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_S3_REGION,
    credentials: {
      accessKeyId: process.env.AWS_S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY
    }
  })

  const fileBuffer = await sharp(file)
    .rotate() // remove metadata
    .jpeg() // convert to jpg
    .extract({ left: pfpCrop.x, top: pfpCrop.y, width: pfpCrop.width, height: pfpCrop.height })
    .resize({ width: 300, height: 300, fit: 'cover' })
    .toBuffer();

  const fileBufferForHash = await sharp(file)
  .rotate() // remove metadata
  .jpeg() // convert to jpg
  .extract({ left: pfpCrop.x, top: pfpCrop.y, width: pfpCrop.width, height: pfpCrop.height })
  .resize({ width: 300, height: 300, fit: 'cover' })
  .raw()
  .ensureAlpha()
  .toBuffer();

  const uint8ClampedArray = new Uint8ClampedArray(fileBufferForHash);
  const blurHash = encode(uint8ClampedArray, 300, 300, 4, 4)

  const command1 = new PutObjectCommand({
    Bucket: "simpictures-pfp",
    Key: `${pfpUuid}.jpg`,
    Body: fileBuffer,
    ContentType: "image/jpeg"
  }) // add to simpictures-media
  await s3client.send(command1)

  const command2 = new DeleteObjectCommand({
    Bucket: 'simpictures-temp',
    Key: pfpUuid,
  }); // delete from temp
  await s3client.send(command2);

  const command3 = new DeleteObjectCommand({
    Bucket: 'simpictures-pfp',
    Key: `${user.pfp}.jpg`,
  }); // delete the old pfp
  
  await s3client.send(command3);

  // set pfp to newUuid in database
  
  await client.query(`UPDATE users SET pfp = $1, pfp_preview_hash = $2 WHERE id = $3`, [pfpUuid,blurHash,user.id])
}

async function deletePfp(){
  const user: any = await checkAuth()

  const client = await pgConnect()

  if(!user || (user.status === "unverified" || user.status === "blocked")){
    return null
  }

  if(!process.env.AWS_S3_REGION || !process.env.AWS_S3_ACCESS_KEY_ID || !process.env.AWS_S3_SECRET_ACCESS_KEY) return null

  const s3client: S3Client = new S3Client({
    region: process.env.AWS_S3_REGION,
    credentials: {
      accessKeyId: process.env.AWS_S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY
    }
  })

  await s3client.send(
    new DeleteObjectCommand({
        Bucket: "simpictures-pfp",
        Key: `${user.pfp}.jpg`
      })
  )

  // set pfp to null in the database
  await client.query(`UPDATE users SET pfp = null, pfp_preview_hash = null WHERE id = $1`, [user.id])
}

export async function updateProfile(prevState: any, formData: FormData, bannerUuid: string | null, pfpUuid: string | null){

    // Convert the S3 object to a Buffer
    const streamToBuffer = async (stream: any) => {
      return new Promise((resolve, reject) => {
        const chunks: any = [];
        stream.on('data', (chunk: any) => chunks.push(chunk));
        stream.on('error', reject);
        stream.on('end', () => resolve(Buffer.concat(chunks)));
      });
    };

  let result: any = {
    banner: "",
    pfp: "",
    quickBio: "",
    bio: "",
    homeAirport: "",
    result: ""
  };

  const client = await pgConnect()

  const user: any = await checkAuth()

  if(!user || (user.status === "unverified" || user.status === "blocked")){
    return false;
  }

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

  try{
    if(pfpUuid){
          // Fetch the object from S3
    const command = new GetObjectCommand({
      Bucket: 'simpictures-temp',
      Key: pfpUuid,
    });

    const s3Object = await s3client.send(command);

    const fileBuffer = await streamToBuffer(s3Object.Body as Readable);
    
    // If working in a Node.js environment, create a File-like object using node-fetch
    const pfpImage = new File([fileBuffer as any], pfpUuid, { 
      type: s3Object.ContentType 
    });
      let pfpCrop: any;
      try{
        pfpCrop = JSON.parse(formData.get("pfpCrop") as string)
      } catch (error: any) {
        return console.log('JSON parsing error: ' + error)
      }
      const pfpData = z.object({
        pfp: z
          .any()
          .refine((file: File) => file?.size <= 16777216, `Max image size is 16MB.`)
          .refine(
            (file: File) => ["image/jpeg", "image/jpg", "image/png"].includes(file?.type),
            "Only .jpg, .jpeg and .png formats are supported."
          )
          .refine(
            async (file: File) => {
              const arrayBuffer = await file.arrayBuffer();
              const uint8Array = new Uint8Array(arrayBuffer);
              
              // JPEG (SOI marker): FF D8
              // PNG (IHDR marker): 89 50 4E 47
              const jpegHeader = [0xFF, 0xD8];
              const pngHeader = [0x89, 0x50, 0x4E, 0x47];
              
              const isJpeg = jpegHeader.every((byte, index) => uint8Array[index] === byte);
              const isPng = pngHeader.every((byte, index) => uint8Array[index] === byte);
              
              return isJpeg || isPng;
            },
            "The file does not match the expected image format."
          )
      });
      try {
        await pfpData.parseAsync({
          pfp: pfpImage,
        })
      } catch (error) {
        const command = new DeleteObjectCommand({
          Bucket: 'simpictures-temp',
          Key: pfpUuid,
        }); // delete from temp
        await s3client.send(command);
        if (error instanceof ZodError) {
          // Handle validation errors
          error.errors.forEach((err) => {
            const field = err.path[0];
            result[field] = err.message;
          });
          console.log(result)
          return result
        } else {
          result.result = "An unexpected error occurred during validation.";
          console.log(result)
          return result
        }
      }
      const buffer = Buffer.from(await pfpImage.arrayBuffer())
      try{
        const command = new DeleteObjectCommand({
          Bucket: 'simpictures-temp',
          Key: pfpUuid,
        }); // delete from temp
        await s3client.send(command);
        await uploadPfp(buffer, pfpImage.name, pfpCrop, pfpUuid)
        logger.info(`${user.username} | profile_pfp_upload`)
      } catch (error: any) {
        const command = new DeleteObjectCommand({
          Bucket: 'simpictures-temp',
          Key: pfpUuid,
        }); // delete from temp
        await s3client.send(command);
        return console.log('Upload error: ' + error)
      }
    }

    const removePfp: any = formData.get("removePfp")

    if(removePfp === "remove"){
      await deletePfp()
    }

    const bannerMode: any = formData.get("bannerMode")
    const bannerColor: any = formData.get("bannerColor")

    if(bannerMode === "image" && bannerUuid) {
      // Fetch the object from S3
      const command = new GetObjectCommand({
        Bucket: 'simpictures-temp',
        Key: bannerUuid,
      });

      const s3Object = await s3client.send(command);

      const fileBuffer = await streamToBuffer(s3Object.Body as Readable);
      
      // If working in a Node.js environment, create a File-like object using node-fetch
      const bannerImage = new File([fileBuffer as any], bannerUuid, { 
        type: s3Object.ContentType 
      });
      const bannerData = z.object({
        banner: z
          .any()
          .refine((file: File) => file?.size <= 16777216, `Max image size is 16MB.`)
          .refine(
            (file: File) => ["image/jpeg", "image/jpg", "image/png"].includes(file?.type),
            "Only .jpg, .jpeg and .png formats are supported."
          )
          .refine(
            async (file: File) => {
              const arrayBuffer = await file.arrayBuffer();
              const uint8Array = new Uint8Array(arrayBuffer);
              
              // JPEG (SOI marker): FF D8
              // PNG (IHDR marker): 89 50 4E 47
              const jpegHeader = [0xFF, 0xD8];
              const pngHeader = [0x89, 0x50, 0x4E, 0x47];
              
              const isJpeg = jpegHeader.every((byte, index) => uint8Array[index] === byte);
              const isPng = pngHeader.every((byte, index) => uint8Array[index] === byte);
              
              return isJpeg || isPng;
            },
            "The file does not match the expected image format."
          )
      });
      try {
        await bannerData.parseAsync({
          banner: bannerImage,
        })
      } catch (error) {
        const command = new DeleteObjectCommand({
          Bucket: 'simpictures-temp',
          Key: bannerUuid,
        }); // delete from temp
        await s3client.send(command);
        if (error instanceof ZodError) {
          // Handle validation errors
          error.errors.forEach((err) => {
            const field = err.path[0];
            result[field] = err.message;
          });
          console.log(result)
          return result
        } else {
          result.result = "An unexpected error occurred during validation." + error;
          return result
        }
      }
      const bannerCrop = JSON.parse(formData.get("bannerCrop") as string)
      const buffer = Buffer.from(await bannerImage.arrayBuffer())
      await uploadBanner(buffer, bannerImage.name, bannerCrop, bannerUuid)
      logger.info(`${user.username} | profile_banner_upload`)

    } else if (bannerMode === "color" && bannerColor !== user.banner){

      await deleteBanner()
      await client.query(`UPDATE users SET banner = $1, banner_preview_hash = null WHERE id = $2`, [bannerColor,user.id])

    }


    const quickBio: string = (formData.get("quickBio") as string) ?? ""

    const bio: string = (formData.get("bio") as string) ?? ""

    const homeAirport: number | null = formData.get("homeAirport") ? Number(formData.get("homeAirport")) : null

    const Data = z.object({
      quickBio: z.string().max(50, { message: "Quick bio must be 50 or less characters long" }),
      bio: z.string().max(500, { message: "Bio must 500 or less characters long" }),
      homeAirport: z.number().nullable()
    });

    // parsing fields to make sure they are right
  
    try {
      const validatedFields = Data.parse({
        quickBio: quickBio,
        bio: bio,
        homeAirport: homeAirport
      })
    } catch (error) {
      if (error instanceof ZodError) {
        // Handle validation errors
        error.errors.forEach((err) => {
          const field = err.path[0];
          result[field] = err.message;
        });
        console.log(result)
        return result
      } else {
        result.result = "An unexpected error occurred during validation.";
        console.log(result)
        return result
      }
    }

    // saving to database

    try{
      await client.query(`UPDATE users SET quick_bio = $1, bio = $2, home_airport_id = $3 WHERE id = $4`, [quickBio,bio,homeAirport,user.id])

      logger.info(`${user.username} | profile_update`)
      // If validation succeeds, set the result to "success"
      result.result = "success";
      return result
    }catch(error){
      result.result = "An unexpected error occurred during saving to database.";
      return result
    }

  }catch(err: any){
    return console.log(err)
  }
}