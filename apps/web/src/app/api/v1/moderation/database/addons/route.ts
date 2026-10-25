import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import handleValidationError from '@/lib/utils/handleValidationError';
import { createAddonSchema } from '@/schemas/catalog.schema';
import { createAddon } from '@/services/moderation/catalog.service';

const allowedFields = [
  'name',
  'airportIds',
  'developerId',
  'flightsimIds',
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

    const validation = createAddonSchema.safeParse(await request.json());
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

    const [error, data] = await createAddon(validation.data, user);

    if (error) {
      switch (error.reason) {
        case 'DeveloperNotFound':
          return NextResponse.json(
            {
              fieldErrors: { developerId: 'Developer not found' },
            } satisfies ApiResponse,
            { status: 400 },
          );
        case 'FlightsimNotFound':
          return NextResponse.json(
            {
              fieldErrors: { flightsimIds: 'Flight simulator not found' },
            } satisfies ApiResponse,
            { status: 400 },
          );
        case 'AirportNotFound':
          return NextResponse.json(
            {
              fieldErrors: { airportIds: 'Airport not found' },
            } satisfies ApiResponse,
            { status: 400 },
          );
        case 'AddonExists':
          return NextResponse.json(
            {
              fieldErrors: {
                name: 'This developer already has an addon with this name',
              },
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

    return NextResponse.json({ data } satisfies ApiResponse, { status: 201 });
  } catch (error) {
    console.error('Error adding an addon:', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
