import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import pgConnect from '@/lib/db/pgConnect';

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key');
  if (!apiKey || apiKey !== process.env.INTERNAL_API_KEY) {
    return NextResponse.json(createErrorResponse('Unauthorized'), {
      status: 401,
    });
  }

  // This endpoint should do the following things:
  // Receive imageKey (uuid)
  // Receice blurhash data
  // Receive image validation results
  // Receive rekognition check results
  // Reject picture and create a security event if rekognition check noticed possible nsfw
  // and if user rekognition results are not ignored. With the rejection, and notifications should be sent as well.
  // Send a log to discord
  // Send a picture to discord queue
  // Update picture data in the database

  const { image_key, blurhash, inappropriate_detected, image_type, user_id } =
    await req.json();

  try {
    const client = await pgConnect();
    if(image_type === 'avatar') {
        await client.query(
          `UPDATE users SET
          pfp = $1,
          pfp_preview_hash = $2,
          pfp_storage_version = $3
          WHERE id = $4`,
          [image_key,blurhash,2,user_id],
        );
    } else if(image_type === 'banner') {
        await client.query(
          `UPDATE users SET
          banner = $1,
          banner_preview_hash = $2,
          banner_storage_version = $3
          WHERE id = $4`,
          [image_key,blurhash,2,user_id],
        );
    }
    return NextResponse.json(createResponse());
  } catch (error) {
    console.error('Error ingesting picture:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
