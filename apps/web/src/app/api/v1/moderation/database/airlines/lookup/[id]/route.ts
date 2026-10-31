import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { pollAirlineLookup } from '@/services/moderation/airlineLookup/airlineLookup.service';
import type { AirlineLookupStatus } from '@/schemas/catalog.schema';

/* Status of a started AI airline lookup, with the answer once it is done. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getSessionUser();
    if (!sessionUserIsDatabaseManager(user)) {
      return NextResponse.json(
        {
          message: 'Unauthorized to perform this action',
        } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const { id } = await params;
    if (!/^resp_\w{1,200}$/.test(id)) {
      return NextResponse.json(
        { message: 'Invalid ID' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const [error, result] = await pollAirlineLookup(id);
    if (error) {
      switch (error.reason) {
        case 'Config':
          return NextResponse.json(
            {
              message: 'AI lookup is not configured on this server',
            } satisfies ApiResponse,
            { status: 503 },
          );
        case 'LookupGone':
          return NextResponse.json(
            {
              message: 'The AI lookup was not found, start it again',
            } satisfies ApiResponse,
            { status: 404 },
          );
        case 'NotFound':
          return NextResponse.json(
            {
              message: [
                'The Wikidata and Wikipedia pages found describe a different airline.',
                ...error.notes,
              ].join(' '),
            } satisfies ApiResponse,
            { status: 404 },
          );
        default:
          return NextResponse.json(
            {
              message: 'AI lookup failed, try again later',
            } satisfies ApiResponse,
            { status: 502 },
          );
      }
    }

    return NextResponse.json({
      data: { result },
    } satisfies ApiResponse<AirlineLookupStatus>);
  } catch (error) {
    console.error('Error polling an airline lookup:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
