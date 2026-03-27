import discordLogger from '@/lib/services/discordLogger';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import sendNotification from '@/lib/services/notificationService';
import pgConnect from '@/lib/db/pgConnect';
import { NextRequest, NextResponse } from 'next/server';
import { sessionUserIsModerator } from '@/lib/services/auth/authPredicates';
import { generatePictureUrl } from '@/lib/pictures/generatePictureUrl';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id); // Extract the `id` from the body

    // Validate the ID
    if (!id || typeof id !== 'number') {
      return NextResponse.json(
        { error: 'Invalid ID format. ID must be a number.' },
        { status: 400 },
      );
    }

    const client = await pgConnect();
    const user = await getSessionUser();

    // Check if the user is authorized
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    if (!sessionUserIsModerator(user)) {
      return NextResponse.json(
        { error: 'Forbidden. Only moderators can highlight pictures.' },
        { status: 403 },
      );
    }

    await client.query(
      `
        INSERT INTO highlighted_pictures (picture_id, highlighted_by)
        VALUES ($1,$2)
        ON CONFLICT (picture_id) DO NOTHING
        `,
      [id, user.id],
    );

    const info = (
      await client.query(
        `
        SELECT user_id, image, storage_version FROM pictures WHERE id = $1
        `,
        [id],
      )
    ).rows[0];

    await sendNotification({
      userId: info.user_id,
      codename: 'picture_highlighted',
      instance: id,
      data: {
        panel: {
          text: 'Congrats, your picture has been highlighted!',
          link: `/picture/${id}`,
          imageUrl: generatePictureUrl(
            info.storage_version,
            info.image,
            'full',
          ),
        },
        email: {
          imageUrl: generatePictureUrl(
            info.storage_version,
            info.image,
            'small',
          ),
          pictureUrl: `https://simpictures.com/picture/${id}`,
        },
      },
    });

    await discordLogger(
      'Submission highlighted',
      `Submission #${id} highlighted by ${user.username}`,
    );

    return NextResponse.json(
      {
        success: true,
        message: `Picture with ID ${id} highlighted successfully.`,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    console.error('Error highlighting a picture:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}
