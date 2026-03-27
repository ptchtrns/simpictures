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

  console.log('hello hello!');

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

  const { image_key, blurhash, inappropriate_detected, accent_color } =
    await req.json();

  try {
    const client = await pgConnect();
    await client.query(
      `UPDATE pictures SET
      moderation_status = 'queued',
      inappropriate_detected = $1,
      accent_color = $2,
      preview_hash = $3
      WHERE image = $4`,
      [inappropriate_detected, accent_color, blurhash, image_key],
    );
    return NextResponse.json(createResponse());
  } catch (error) {
    console.error('Error ingesting picture:', error);
    return NextResponse.json(createErrorResponse('Unexpected error'), {
      status: 500,
    });
  }
}
