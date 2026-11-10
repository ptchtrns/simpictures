import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { resolveReportSchema } from '@/schemas/report.schema';
import { resolveReport } from '@/services/reports/report.service';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const id = Number((await params).id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: 'Invalid ID.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const user = await getSessionUser();
    if (!sessionUserIsAdmin(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const parsed = resolveReportSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: parsed.error.issues[0]?.message ?? 'Invalid resolution.',
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await resolveReport(user, id, parsed.data);

    if (error) {
      switch (error.reason) {
        case 'NotFound':
          return NextResponse.json(
            { message: 'Report not found.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'AlreadyHandled':
          return NextResponse.json(
            {
              message: 'This report has already been handled.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'AppealResolvedByAccepting':
          return NextResponse.json(
            {
              message:
                'An appeal is resolved by accepting the picture from its edit page.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'DeletionFailed':
          return NextResponse.json(
            {
              message: 'The picture could not be deleted, try again.',
            } satisfies ApiResponse,
            { status: 500 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.error('Error resolving report:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
