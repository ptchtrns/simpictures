import z from 'zod';

const catalogName = (subject: string) =>
  z
    .string()
    .trim()
    .min(1, { message: `${subject} name is required` })
    .max(255, { message: 'Name must be 255 or less characters long' });

const catalogId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

const flightsimIds = z
  .array(catalogId)
  .min(1, { message: 'Select at least one flight simulator' })
  .max(50);

export const createAirlineSchema = z.object({
  name: catalogName('Airline'),
  iata: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2}$/, {
      message: 'IATA code must be 2 letters or digits',
    }),
  icao: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, { message: 'ICAO code must be 3 letters' }),
  callsign: z
    .string()
    .trim()
    .toUpperCase()
    .max(255, { message: 'Callsign must be 255 or less characters long' }),
});

export type CreateAirlineInput = z.infer<typeof createAirlineSchema>;

export const createDeveloperSchema = z.object({
  name: catalogName('Developer'),
});

export type CreateDeveloperInput = z.infer<typeof createDeveloperSchema>;

export const createAddonSchema = z.object({
  name: catalogName('Addon'),
  airportIds: z.array(catalogId).max(50, {
    message: 'An addon can list 50 airports at most',
  }),
  developerId: catalogId,
  flightsimIds,
});

export type CreateAddonInput = z.infer<typeof createAddonSchema>;

export const createAircraftSchema = z.object({
  name: catalogName('Aircraft'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,4}$/, {
      message: 'ICAO type designator must be 2 to 4 letters or digits',
    }),
  developerId: catalogId,
  flightsimIds,
});

export type CreateAircraftInput = z.infer<typeof createAircraftSchema>;
