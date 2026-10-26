import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { createAirlineSchema } from '@/schemas/catalog.schema';
import { createAirline } from '@/services/moderation/catalog.service';

const allowedFields = [
  'name',
  'legalName',
  'type',
  'country',
  'foundedYear',
  'ceasedYear',
  'parentId',
  'designators',
  'iataCodes',
  'names',
  'relations',
] as const;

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

    const validation = createAirlineSchema.safeParse(await request.json());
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

    const [error, data] = await createAirline(validation.data, user);

    if (error) {
      switch (error.reason) {
        case 'DesignatorTaken':
          return NextResponse.json(
            {
              fieldErrors: {
                designators: `ICAO code ${error.icao} is held by ${error.airlineName} for overlapping dates`,
              },
            } satisfies ApiResponse,
            { status: 409 },
          );
        case 'RelatedAirlineNotFound':
          return NextResponse.json(
            {
              message: 'A related airline was not found',
            } satisfies ApiResponse,
            { status: 404 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding an airline:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
