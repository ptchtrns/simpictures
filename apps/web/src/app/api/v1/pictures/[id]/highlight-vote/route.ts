import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { highlightVoteSchema } from '@/schemas/picture.schema';
import { castHighlightVote } from '@/services/pictures/highlightVote.service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id);

    if (!id || isNaN(id)) {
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

    if (!sessionUserIsModerator(user)) {
      return NextResponse.json(
        {
          message: 'Forbidden. Only moderators can vote on highlights.',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const parsed = highlightVoteSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { message: 'Invalid highlight vote.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await castHighlightVote(
      id,
      user,
      parsed.data.vote,
      parsed.data.message ?? null,
    );

    if (error) {
      switch (error.reason) {
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'AlreadyHighlighted':
          return NextResponse.json(
            {
              message: 'Picture is already highlighted.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'IsAuthor':
          return NextResponse.json(
            {
              message: 'You cannot vote on your own submission.',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'AlreadyVoted':
          return NextResponse.json(
            {
              message: 'You have already voted on this picture.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
