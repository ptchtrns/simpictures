import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';
import handleValidationError from '@/lib/utils/handleValidationError';
import { airlineSchema } from '@/schemas/catalog.schema';
import type { AirlineInputError } from '@/services/moderation/catalog.service';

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

/* Validates an airline add or edit body, shared by both routes. */
export function parseAirlineBody(body: unknown) {
  const validation = airlineSchema.safeParse(body);
  if (validation.success) return { data: validation.data } as const;

  const { root, fieldErrors } = handleValidationError(
    validation.error,
    allowedFields,
  );
  return {
    response: NextResponse.json(
      { message: root, fieldErrors } satisfies ApiResponse,
      { status: 400 },
    ),
  } as const;
}

export function airlineErrorResponse(error: AirlineInputError) {
  switch (error.reason) {
    case 'AirlineNotFound':
      return NextResponse.json(
        { message: 'Airline not found' } satisfies ApiResponse,
        { status: 404 },
      );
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
        { message: 'A related airline was not found' } satisfies ApiResponse,
        { status: 404 },
      );
    case 'RelatedToItself':
      return NextResponse.json(
        {
          message: "An airline can't be its own parent or related airline",
        } satisfies ApiResponse,
        { status: 400 },
      );
    case 'ParentLoop':
      return NextResponse.json(
        {
          fieldErrors: {
            parentId: 'The parent airline is owned by this airline',
          },
        } satisfies ApiResponse,
        { status: 400 },
      );
    default:
      return NextResponse.json(
        { message: 'Unexpected error' } satisfies ApiResponse,
        { status: 500 },
      );
  }
}
