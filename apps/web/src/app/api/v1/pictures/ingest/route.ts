import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import pool from '@/lib/db/pool';
import axios from 'axios';
import discordLogger from '@/lib/services/discordLogger';

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey || apiKey !== process.env.INTERNAL_API_KEY) {
    return NextResponse.json(createErrorResponse('Unauthorized'), {
      status: 401,
    });
  }

  // This endpoint should do the following things:
  // Receive image validation results
  // Reject picture and create a security event if rekognition check noticed possible nsfw
  // and if user rekognition results are not ignored. With the rejection, and notifications should be sent as well.
  // Send a log to discord
  // Send a picture to discord queue
  // Update picture data in the database

  const { image_key, blurhash, inappropriate_detected, accent_color } =
    await req.json();
  
  const queryResult = (await pool.query(
      `SELECT
      id,
      preview_uuid
      FROM pictures
      WHERE image = $1`,
      [image_key],
    )).rows[0];

  if(inappropriate_detected) {
    await discordLogger(
      'NSFW detected',
      `NSFW has been detected on [submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.preview_uuid}), moderator action required`,
    );
  }

  try {
    await pool.query(
      `UPDATE pictures SET
      moderation_status = 'queued',
      inappropriate_detected = $1,
      accent_color = $2,
      preview_hash = $3
      WHERE image = $4`,
      [inappropriate_detected, accent_color, blurhash, image_key],
    );
    // Add submission to queue channel in discord
    await axios
      .post(
        `${process.env.DISCORD_SERVICE_BASE_URL}/discord/queue?id=${queryResult.id}`,
        null,
        {
          headers: {
            'X-API-KEY': process.env.DISCORD_SERVICE_KEY,
          },
        },
      )
      .then((response) => {
        console.log('Success:', response.data);
      })
      .catch((error) => {
        console.error('Error:', error);
      });
    await discordLogger(
      'Submission processed',
      `[Submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.preview_uuid}) has been processed and has entered the queue`,
    );
    return NextResponse.json(createResponse());
  } catch (error) {
    console.error('Error ingesting picture:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
