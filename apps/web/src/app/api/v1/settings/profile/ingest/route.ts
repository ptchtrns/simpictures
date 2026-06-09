import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import pool from '@/lib/db/pool';
import discordLogger from '@/services/discordLogger.service';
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
    image_type,
    user_id,
    processing_failed,
    failure_reason,
  } = await req.json();

  // Handle upstream processing failures (invalid format, processing error)
  if (processing_failed) {
    await discordLogger(
      'Profile image processing failed',
      `Profile image processing failed for user \`${user_id}\`, key \`${image_key}\` (reason: ${failure_reason ?? 'unknown'})`,
    );
    return NextResponse.json({} satisfies ApiResponse);
  }

  // Handle NSFW detection — reject the image, do not update the user's profile
  if (inappropriate_detected) {
    await addEvent({
      type: 'nsfw_detected',
      successful: false,
      ip: 'system',
      location: 'system',
      userId: parseInt(user_id, 10),
      resultCode: 'nsfw_detected',
    });
    await discordLogger(
      'NSFW detected on profile image',
      `NSFW content detected on ${image_type} upload for user \`${user_id}\`, key \`${image_key}\`. Image rejected.`,
    );
    return NextResponse.json({} satisfies ApiResponse);
  }

  try {
    if (image_type === 'avatar') {
      await pool.query(
        `UPDATE users SET
        pfp = $1,
        pfp_preview_hash = $2,
        pfp_storage_version = $3
        WHERE id = $4`,
        [image_key, blurhash, 2, user_id],
      );
    } else if (image_type === 'banner') {
      await pool.query(
        `UPDATE users SET
        banner = $1,
        banner_preview_hash = $2,
        banner_storage_version = $3
        WHERE id = $4`,
        [image_key, blurhash, 2, user_id],
      );
    }
    await discordLogger(
      'Profile image updated',
      `User \`${user_id}\` updated their ${image_type} (key: \`${image_key}\`)`,
    );
    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error ingesting profile image:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
