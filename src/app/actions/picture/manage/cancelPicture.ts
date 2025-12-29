"use server";

import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import pgConnect from "@/lib/db/pgConnect";
import logger from "@/lib/services/logger";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import axios from "axios";

export default async function cancelPicture(id: string) {
  const user = await internal_checkAuth();
  const client = await pgConnect();

  if (!user) {
    return false;
  }

  try {
    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        id,
      ])
    ).rows[0];

    if (!picture) {
      // if there is no such picture
      return false;
    }

    if (picture.user_id !== user.id && user.status !== "moderator") {
      // if user is not the same or not moderator
      return false;
    }

    // Remove submission from discord queue channel
    // Important: done BEFORE deleting from the database
    await axios
      .delete(`${process.env.BACKEND_BASE_URL}/discord/queue?id=${id}`, {
        headers: {
          "X-API-KEY": process.env.BACKEND_INTERNAL_API_KEY,
        },
      })
      .then((response) => {
        console.log("Success:", response.data);
      })
      .catch((error) => {
        console.error("Error:", error);
      });

    await client.query(`DELETE FROM pictures WHERE id = $1`, [id]);

    if (
      !process.env.AWS_REGION ||
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.AWS_SECRET_ACCESS_KEY
    ) {
      return false;
    }

    const s3client: S3Client = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    const params = {
      Bucket: "simpictures-media",
      Key: `${picture.image}.jpg`,
    };

    const command = new DeleteObjectCommand(params);
    await s3client.send(command);

    logger.info(`${user.username} | picture_cancel`);

    return true;
  } catch (err: unknown) {
    console.log(err);
    return console.log("picture cancel error: " + err);
  }
}
