import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import uploadLimit from '@/services/pictures/uploadLimit.service';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import type { PictureRow } from '@/db/queries/pictures';

export type UploadData = {
  uploadLimit: {
    current: number;
    limit: number;
    hasAcceptedPicture: boolean;
  };
  drafts: PictureRow[];
};

export async function GET() {
  try {
    const user = await getSessionUser();
    const [limit, { rows: drafts }] = await Promise.all([
      uploadLimit(user),
      fetchPictures({
        filter: { status: 'drafted' },
        sortBy: 'createdAt',
        user,
      }),
    ]);

    return NextResponse.json({
      data: { uploadLimit: limit, drafts },
    } satisfies ApiResponse<UploadData>);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
