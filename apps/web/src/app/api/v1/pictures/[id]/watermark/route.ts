import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { z } from 'zod';

const watermarkConfigSchema = z.object({
  x: z.number(),
  y: z.number(),
  scale: z.number(),
  opacity: z.number(),
  variant: z.enum(['dark', 'white']),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id);

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { message: 'Invalid picture ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const parsed = watermarkConfigSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Invalid watermark config.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const { x, y, scale, opacity, variant } = parsed.data;

    // Verify the picture belongs to the requesting user
    const picture = await pool.query(
      `SELECT id, user_id, image, watermark, is_published FROM pictures WHERE id = $1`,
      [id],
    );

    if (picture.rows.length === 0) {
      return NextResponse.json(
        { message: 'Picture not found.' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    if (picture.rows[0].user_id !== user.id) {
      return NextResponse.json(
        { message: 'Forbidden.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    if (picture.rows[0].watermark !== null) {
      return NextResponse.json(
        { message: 'Picture is already watermarked.' } satisfies ApiResponse,
        { status: 409 },
      );
    }

    await pool.query(`UPDATE pictures SET watermark = $1 WHERE id = $2`, [
      { x, y, scale, opacity, variant },
      id,
    ]);

    // TODO: apply watermark to the image using x, y, scale, opacity, variant
    // e.g. enqueue a job or call a processing service here
    if (process.env.APPLICATION_ENVIRONMENT !== 'prod') {
      console.log(
        'A watermark is being applied. To manually invoke image processing function, you can use the following command:',
        `pnpm --filter @simpictures/image-process invoke -- --watermark --image ${picture.rows[0].image} --x ${x} --y ${y} --scale ${scale} --opacity ${opacity} --variant ${variant}`,
      );
    } else {
      if (
        !process.env.AWS_REGION ||
        !process.env.AWS_ACCESS_KEY_ID ||
        !process.env.AWS_SECRET_ACCESS_KEY
      ) {
        return NextResponse.json(
          { message: 'Service misconfigured.' } satisfies ApiResponse,
          { status: 503 },
        );
      }
      const lambda = new LambdaClient({
        region: process.env.AWS_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });

      const payload = {
        image: picture.rows[0].image,
        x,
        y,
        scale,
        opacity,
        variant,
      };

      const command = new InvokeCommand({
        FunctionName: process.env.IMAGE_PROCESS_LAMBDA_ARN,
        InvocationType: 'Event',
        Payload: Buffer.from(JSON.stringify(payload)),
      });

      await lambda.send(command);
    }

    return NextResponse.json(
      {
        data: null,
        message: 'Watermark applied successfully.',
      } satisfies ApiResponse,
      { status: 200 },
    );
  } catch (error) {
    console.error('Error applying watermark:', error);
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
