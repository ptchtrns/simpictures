import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import rejectSubmission from '@/services/submissions/rejectSubmission.service';
import handleValidationError from '@/lib/utils/handleValidationError';
import { rejectSchema } from '@/schemas/pictureScreener.schema';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserCanScreen,
  sessionUserIsAdmin,
} from '@/lib/utils/authPredicates';

const allowedFields = [
  'picture',
  'screenerNotes',
  'rejectionReasons',
  'customReason',
  'ignoreOtherReasons',
] as const;

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    // Admins without a screening role may still force a decision
    if (!sessionUserCanScreen(user) && !sessionUserIsAdmin(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const body = await req.json();
    const validation = rejectSchema.safeParse(body);
    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await rejectSubmission(validation.data, user);
    if (error) {
      switch (error.reason) {
        case 'AdminOnly':
          return NextResponse.json(
            {
              message: 'Only admins can force a decision',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'PictureNotFound':
          return NextResponse.json(
            { message: 'Picture not found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'DecisionAlreadyTaken':
          return NextResponse.json(
            { message: 'Decision already taken' } satisfies ApiResponse,
            { status: 409 },
          );
        case 'EscalatedSeniorScreenerOnly':
          return NextResponse.json(
            {
              message: 'Only senior screeners can act on escalated pictures',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'CustomFieldsDatabaseManagerOnly':
          return NextResponse.json(
            {
              message:
                'Only database managers can act on pictures with custom fields',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'NotEscalated':
          return NextResponse.json(
            {
              message:
                "Other screeners' reasons can only be ignored on escalated pictures",
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'ScreenerOnly':
          return NextResponse.json(
            {
              message: 'Only screeners can act on this picture',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'OwnPicture':
          return NextResponse.json(
            {
              message: "You can't vote on your own picture",
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'AlreadyVoted':
          return NextResponse.json(
            {
              message: 'You have already voted on this picture',
            } satisfies ApiResponse,
            { status: 409 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error processing submission:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
