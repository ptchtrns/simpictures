import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import sendNotification from '@/lib/services/notificationService';
import pgConnect from '@/lib/db/pgConnect';
import { NextRequest, NextResponse } from 'next/server';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import { generatePictureUrl } from '@/lib/pictures/generatePictureUrl';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const pictureId = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!pictureId || typeof pictureId !== 'number') {
      return NextResponse.json(createErrorResponse('Invalid ID.'), {
        status: 400,
      });
    }

    const client = await pgConnect();
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(createErrorResponse('Not authenticated.'), {
        status: 401,
      });
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(createErrorResponse('Unauthorized.'), {
        status: 403,
      });
    }

    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(
        createErrorResponse('No picture with id found'),
        { status: 404 },
      );
    }

    const likedUsers = (
      await client.query(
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
    return NextResponse.json(createResponse(likedUsers));
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(createErrorResponse('Internal Server Error'), {
      status: 500,
    });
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
      return NextResponse.json(createErrorResponse('Invalid ID.'), {
        status: 400,
      });
    }

    const client = await pgConnect();
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(createErrorResponse('Unauthorized.'), {
        status: 401,
      });
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(createErrorResponse('Forbidden.'), {
        status: 403,
      });
    }

    const picture = (
      await client.query(
        `SELECT image, user_id, storage_version FROM pictures WHERE id = $1`,
        [pictureId],
      )
    ).rows[0];

    if (!picture) {
      return NextResponse.json(
        createErrorResponse('No picture with id found'),
        { status: 404 },
      );
    }

    const res = await client.query(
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
      await client.query(
        `INSERT INTO picture_likes (picture_id, user_id) VALUES ($1, $2)`,
        [pictureId, user.id],
      );
    }

    const currentCount = (
      await client.query(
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
    return NextResponse.json(createResponse());
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(createErrorResponse('Internal Server Error'), {
      status: 500,
    });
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
      return NextResponse.json(createErrorResponse('Invalid ID.'), {
        status: 400,
      });
    }

    const client = await pgConnect();
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(createErrorResponse('Not authenticated.'), {
        status: 403,
      });
    }

    if (user.status === 'banned' || user.status === 'unverified') {
      return NextResponse.json(createErrorResponse('Unauthorized.'), {
        status: 403,
      });
    }

    const picture = (
      await client.query(`SELECT image, user_id FROM pictures WHERE id = $1`, [
        pictureId,
      ])
    ).rows[0];

    if (!picture) {
      return NextResponse.json(
        createErrorResponse('No picture with id found'),
        { status: 404 },
      );
    }

    const res = await client.query(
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
      await client.query(
        `DELETE FROM picture_likes WHERE picture_id = $1 AND user_id = $2`,
        [pictureId, user.id],
      );
    }
    return NextResponse.json(createResponse());
  } catch (error: unknown) {
    console.error('Unexpected error:', error);
    return NextResponse.json(createErrorResponse('Internal Server Error'), {
      status: 500,
    });
  }
}
