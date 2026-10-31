import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { airlineLookupSchema } from '@/schemas/catalog.schema';
import { lookupAirline } from '@/services/moderation/airlineLookup/airlineLookup.service';

// Fetching the sources and the AI answer can take a few minutes
export const maxDuration = 300;

/* AI lookup of an airline for the airline form, saves nothing. */
export async function POST(request: NextRequest) {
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

    const validation = airlineLookupSchema.safeParse(await request.json());
    if (!validation.success) {
      const { root } = handleValidationError(validation.error, []);
      return NextResponse.json({ message: root } satisfies ApiResponse, {
        status: 400,
      });
    }

    const [error, data] = await lookupAirline(validation.data);
    if (error) {
      switch (error.reason) {
        case 'Config':
          return NextResponse.json(
            {
              message: 'AI lookup is not configured on this server',
            } satisfies ApiResponse,
            { status: 503 },
          );
        case 'NoSources':
          return NextResponse.json(
            {
              message:
                'No Wikidata item matches the name or ICAO codes of this airline.',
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
        case 'SourcesFailed':
          return NextResponse.json(
            {
              message:
                'Wikidata or Wikipedia could not be reached, try again later',
            } satisfies ApiResponse,
            { status: 502 },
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

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch (error) {
    console.error('Error looking up an airline:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
