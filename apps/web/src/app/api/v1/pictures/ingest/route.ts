import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { addEvent } from '@/services/securityEvents.service';

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey || apiKey !== process.env.INGEST_KEY) {
    return NextResponse.json(
      { message: 'Unauthorized' } satisfies ApiResponse,
      { status: 401 },
    );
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
    return NextResponse.json(
      { message: 'Picture not found' } satisfies ApiResponse,
      { status: 404 },
    );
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
      return NextResponse.json(
        { message: 'Unexpected error' } satisfies ApiResponse,
        { status: 500 },
      );
    }

    return NextResponse.json({} satisfies ApiResponse);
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
    await sendDiscordMessage({
      type: 'queue_create',
      pictureId: queryResult.id,
    });
    await discordLogger(
      'Submission processed',
      `[Submission](${process.env.NEXT_PUBLIC_BASE_URL}/picture/preview/${queryResult.preview_uuid}) has been processed and has entered the queue`,
    );
    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error ingesting picture:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
