import { getSessionUser } from '@/services/auth/getSessionUser';
import sendNotification from '@/services/notification.service';
import pool from '@/lib/db/pool';
import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { generatePictureUrl } from '@simpictures/shared';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== 'number') {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Not authenticated.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const picture = (
      await pool.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(
        { message: 'No picture with id found' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    const likedUsers = (
      await pool.query(
        `
      SELECT users.id,
        users.username,
        users.pfp,
        users.pfp_preview_hash,
        users.pfp_storage_version
      FROM picture_likes
      JOIN users ON users.id = picture_likes.user_id
      WHERE picture_likes.picture_id = $1
      ORDER BY picture_likes.created_at DESC;
      `,
        [pictureId],
      )
    ).rows;
    return NextResponse.json({ data: likedUsers } satisfies ApiResponse);
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== 'number') {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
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

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Forbidden.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const picture = (
      await pool.query(
        `SELECT image, user_id, storage_version FROM pictures WHERE id = $1`,
        [pictureId],
      )
    ).rows[0];

    if (!picture) {
      return NextResponse.json(
        { message: 'No picture with id found' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    const res = await pool.query(
      `
        SELECT EXISTS (
            SELECT 1
            FROM picture_likes
            WHERE picture_id = $1 AND user_id = $2
        ) AS exists;
    `,
      [pictureId, user.id],
    );
    const exists = res.rows[0].exists;

    if (!exists) {
      await pool.query(
        `INSERT INTO picture_likes (picture_id, user_id) VALUES ($1, $2)`,
        [pictureId, user.id],
      );
    }

    const currentCount = (
      await pool.query(
        `
      SELECT COUNT(*)
      FROM picture_likes
      WHERE picture_id = $1
      `,
        [pictureId],
      )
    ).rows[0]['count'];

    if (currentCount == 5) {
      await sendNotification({
        userId: picture.user_id,
        codename: 'picture_like_5',
        instance: pictureId,
        data: {
          panel: {
            text: 'Your picture got 5 likes!',
            link: `/picture/${pictureId}`,
            imageUrl: generatePictureUrl(
              picture.storage_version,
              picture.image,
              'full',
            ),
          },
          email: {
            imageUrl: generatePictureUrl(
              picture.storage_version,
              picture.image,
              'small',
            ),
            pictureUrl: `https://simpictures.com/picture/${pictureId}`,
            likesNumber: 5,
          },
        },
      });
    } else if (currentCount == 15) {
      await sendNotification({
        userId: picture.user_id,
        codename: 'picture_like_15',
        instance: pictureId,
        data: {
          panel: {
            text: 'Your picture got 15 likes!',
            link: `/picture/${pictureId}`,
            imageUrl: generatePictureUrl(
              picture.storage_version,
              picture.image,
              'full',
            ),
          },
          email: {
            imageUrl: generatePictureUrl(
              picture.storage_version,
              picture.image,
              'small',
            ),
            pictureUrl: `https://simpictures.com/picture/${pictureId}`,
            likesNumber: 15,
          },
        },
      });
    }
    return NextResponse.json({} satisfies ApiResponse);
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== 'number') {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Not authenticated.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    if (user.status === 'banned' || user.status === 'unverified') {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const picture = (
      await pool.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(
        { message: 'No picture with id found' } satisfies ApiResponse,
        { status: 404 },
      );
    }

    const res = await pool.query(
      `
        SELECT EXISTS (
            SELECT 1
            FROM picture_likes
            WHERE picture_id = $1 AND user_id = $2
        ) AS exists;
    `,
      [pictureId, user.id],
    );
    const exists = res.rows[0].exists;

    if (exists) {
      await pool.query(
        `DELETE FROM picture_likes WHERE picture_id = $1 AND user_id = $2`,
        [pictureId, user.id],
      );
    }
    return NextResponse.json({} satisfies ApiResponse);
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
