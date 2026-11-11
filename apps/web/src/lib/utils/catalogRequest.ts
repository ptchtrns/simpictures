import 'server-only';

import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import { ApiResponse } from '@/types/response';
import handleValidationError from '@/lib/utils/handleValidationError';
import {
  addonGroupSchema,
  addonSchema,
  developerSchema,
} from '@/schemas/catalog.schema';
import type {
  AddonGroupInputError,
  AddonInputError,
  DeveloperInputError,
} from '@/services/moderation/catalog.service';

/*
 * Request bodies and error responses of the database add and edit routes,
 * shared by the POST and PUT handlers of each entry type.
 */

const parseBody =
  <T>(schema: ZodType<T>, allowedFields: readonly string[]) =>
  (body: unknown) => {
    const validation = schema.safeParse(body);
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
  };

export const parseDeveloperBody = parseBody(developerSchema, [
  'name',
  'shortName',
  'legalName',
  'type',
  'names',
  'links',
]);

export const parseAddonBody = parseBody(addonSchema, [
  'name',
  'types',
  'pricing',
  'releaseDate',
  'developers',
  'flightsims',
  'aircraftTypeIds',
  'airportIds',
  'relations',
  'groupIds',
  'links',
]);

export const parseAddonGroupBody = parseBody(addonGroupSchema, [
  'name',
  'kind',
  'description',
  'addonIds',
  'pricing',
  'releaseDate',
  'links',
]);

// Positive integer ID from a route segment, null when invalid.
export const parseCatalogId = (value: string) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Optional ID filter from a search param, undefined when missing or invalid.
export const parseIdParam = (value: string | null) =>
  (value ? parseCatalogId(value) : null) ?? undefined;

// Option filter from a search param, undefined when not one of the options.
export const parseOptionParam = <T extends string>(
  options: readonly { value: T }[],
  value: string | null,
) => options.find((option) => option.value === value)?.value;

const fieldError = (field: string, message: string, status: number) =>
  NextResponse.json(
    { fieldErrors: { [field]: message } } satisfies ApiResponse,
    {
      status,
    },
  );

const messageError = (message: string, status: number) =>
  NextResponse.json({ message } satisfies ApiResponse, { status });

export function developerErrorResponse(error: DeveloperInputError) {
  switch (error.reason) {
    case 'DeveloperNotFound':
      return messageError('Developer not found', 404);
    case 'DeveloperExists':
      return fieldError(
        'name',
        'A developer with this name already exists',
        409,
      );
    default:
      return messageError('Unexpected error', 500);
  }
}

export function addonErrorResponse(error: AddonInputError) {
  switch (error.reason) {
    case 'AddonNotFound':
      return messageError('Addon not found', 404);
    case 'DeveloperNotFound':
      return fieldError('developers', 'Developer not found', 400);
    case 'FlightsimNotFound':
      return fieldError('flightsims', 'Flight simulator not found', 400);
    case 'AirportNotFound':
      return fieldError('airportIds', 'Airport not found', 400);
    case 'AircraftTypeNotFound':
      return fieldError('aircraftTypeIds', 'Aircraft type not found', 400);
    case 'RelatedAddonNotFound':
      return fieldError('relations', 'Related addon not found', 400);
    case 'RelatedToItself':
      return fieldError('relations', "An addon can't relate to itself", 400);
    case 'AddonGroupNotFound':
      return fieldError('groupIds', 'Group not found', 400);
    case 'AddonExists':
      return fieldError(
        'name',
        'A main developer already has an addon with this name',
        409,
      );
    default:
      return messageError('Unexpected error', 500);
  }
}

export function addonGroupErrorResponse(error: AddonGroupInputError) {
  switch (error.reason) {
    case 'AddonGroupNotFound':
      return messageError('Group not found', 404);
    case 'AddonNotFound':
      return fieldError('addonIds', 'Addon not found', 400);
    case 'FlightsimNotFound':
      return fieldError('links', 'Flight simulator not found', 400);
    case 'AddonGroupExists':
      return fieldError('name', 'A group with this name already exists', 409);
    default:
      return messageError('Unexpected error', 500);
  }
}
