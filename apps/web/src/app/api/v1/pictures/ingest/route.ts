import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import pool from '@/lib/db/pool';
import axios from 'axios';
import discordLogger from '@/lib/services/discordLogger';
import { addEvent } from '@/lib/services/securityEvents';

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey || apiKey !== process.env.INTERNAL_API_KEY) {
    return NextResponse.json(createErrorResponse('Unauthorized'), {
      status: 401,
    });
  }

  const {
    image_key,
    blurhash,
    inappropriate_detected,
    accent_color,
    processing_failed,
    failure_reason,
  } = await req.json();

  const queryResult = (
    await pool.query(
      `SELECT id, preview_uuid, user_id FROM pictures WHERE image = $1`,
      [image_key],
    )
  ).rows[0];

  if (!queryResult) {
    return NextResponse.json(createErrorResponse('Picture not found'), {
      status: 404,
    });
  }

  // Handle upstream processing failures (invalid format, processing error)
  if (processing_failed) {
    const message =
      failure_reason === 'invalid_format'
        ? 'Image format not supported. Please upload a JPEG or PNG.'
        : 'Image processing failed. Please try resubmitting.';

    try {
      await pool.query(
        `UPDATE pictures SET moderation_status = 'rejected', moderation_message = $1 WHERE image = $2`,
        [message, image_key],
      );
      await discordLogger(
        'Image processing failed',
        `Image processing failed for submission with key \`${image_key}\` (reason: ${failure_reason ?? 'unknown'})`,
      );
    } catch (error) {
      console.error('Error handling processing failure:', error);
      return NextResponse.json(createErrorResponse('Unexpected error'), {
        status: 500,
      });
    }

    return NextResponse.json(createResponse());
  }

  // Log security event and Discord alert if NSFW detected
  if (inappropriate_detected) {
    await addEvent({
      type: 'nsfw_detected',
      successful: true,
      ip: 'system',
      location: 'system',
      userId: queryResult.user_id,
      resultCode: 'nsfw_detected',
    });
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
