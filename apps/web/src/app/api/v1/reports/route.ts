import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { createReportSchema } from '@/schemas/report.schema';
import { createReport } from '@/services/reports/report.service';

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        {
          message: 'Verify your e-mail to send reports and requests.',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const parsed = createReportSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: parsed.error.issues[0]?.message ?? 'Invalid report.',
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error] = await createReport(user, parsed.data);

    if (error) {
      switch (error.reason) {
        case 'TargetNotFound':
          return NextResponse.json(
            { message: 'Not found.' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'OwnTarget':
          return NextResponse.json(
            {
              message: 'You cannot report your own content.',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'Forbidden':
          return NextResponse.json(
            {
              message:
                parsed.data.kind === 'rejection_appeal'
                  ? 'Only the author can appeal a rejected picture.'
                  : 'Only the author can request deleting an accepted picture.',
            } satisfies ApiResponse,
            { status: 403 },
          );
        case 'AlreadyAppealed':
          return NextResponse.json(
            {
              message: 'This picture has already been appealed.',
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'AlreadyReported':
          return NextResponse.json(
            {
              message:
                'You already have an open report or request of this kind here.',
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
