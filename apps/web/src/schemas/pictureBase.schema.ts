import { PictureCategoryValue, pictureCategories } from '@simpictures/shared';
import {
  isAircraftRequired,
  isLocationRequired,
  pictureCategoryValues,
} from '@/lib/utils/pictureCategoryFields';
import { z } from 'zod';
import { customNameField, numericId } from './pictureShared.schema';

/**
 * A single addon: either a picked entity id or a free-text custom name. The
 * client sends these as their real JSON type (number vs string) — see
 * `toAddonPayloadValue` — so no guessing is needed here.
 */
export const addonFieldSchema = z.union([
  z
    .string()
    .min(2, { message: 'Addon name must be 2 or more characters long' })
    .max(100, { message: 'Addon name must be 100 or less characters long' }),
  z.number().int().positive(),
]);

export const pictureUploadBaseSchema = z.object({
  flightsim: numericId(
    z.number({ error: 'Flight simulator is required' }).int().positive(),
  ),
  category: z.enum(pictureCategoryValues, { message: 'Category is required' }),
  subcategory: z.enum(
    pictureCategories.flatMap((cat) =>
      cat.subcategories.map((sub) => sub.value),
    ),
    { message: 'Subcategory is incorrect' },
  ),
  aircraft: numericId(z.number().int().positive()).optional().nullable(),
  aircraftCustom: customNameField('Aircraft'),
  aircraftReg: z
    .string()
    .max(10, {
      message:
        'Aircraft registration number must be 10 or less characters long',
    })
    .optional(),
  airline: numericId(z.number().int().positive()).optional().nullable(),
  airlineCustom: customNameField('Airline'),
  departure: numericId(z.number().int().positive().optional()),
  arrival: numericId(z.number().int().positive().optional()),
  flightNumber: z.string().max(8, {
    message: 'Flight number must be 8 or less characters long',
  }),
  callsign: z
    .string()
    .max(10, { message: 'Callsign must be 10 or less characters long' }),
  blockTime: z.string().regex(/^[0-9]{4}$/, {
    message: 'Block time must be exactly 4 digits long (0-9)',
  }),
  locationAirport: numericId(z.number().int().positive().nullish()),
  customLocation: z
    .string()
    .max(100, { message: 'Location must be 100 or less characters long' })
    .nullish(),
  addons: z.array(addonFieldSchema),
  description: z.string().max(1000, {
    message: 'Description must be 1000 or less characters long',
  }),
  license: z.enum(['All Rights Reserved', 'CC BY-ND 4.0'], {
    message: 'Please choose a license',
  }),
  crop: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
      x: z.number().nonnegative(),
      y: z.number().nonnegative(),
    })
    .refine(
      (crop) =>
        [16 / 9, 16 / 10, 3 / 2].some(
          (r) => Math.abs(crop.width / crop.height - r) < 0.01,
        ),
      { message: 'Crop ratio is not allowed.' },
    ),
  imageMimeType: z.enum(['image/jpeg', 'image/png'], {
    message: 'Only JPG and PNG files are allowed',
  }),
});

export function aircraftRefine(
  data: {
    category: string;
    aircraft?: unknown;
    aircraftCustom?: unknown;
    aircraftReg?: string | null;
  },
  ctx: z.RefinementCtx,
) {
  const hasAircraft = !!data.aircraft || !!data.aircraftCustom;

  if (isAircraftRequired(data.category as PictureCategoryValue)) {
    if (!hasAircraft) {
      ctx.addIssue({
        code: 'custom',
        message: 'Aircraft is required',
        path: ['aircraft'],
      });
    }
    if (!data.aircraftReg) {
      ctx.addIssue({
        code: 'custom',
        message: 'Aircraft registration is required',
        path: ['aircraftReg'],
      });
    }
    return;
  }

  if (hasAircraft && !data.aircraftReg) {
    ctx.addIssue({
      code: 'custom',
      message: 'Aircraft registration is required when aircraft is set',
      path: ['aircraftReg'],
    });
  }
  if (!hasAircraft && data.aircraftReg) {
    ctx.addIssue({
      code: 'custom',
      message: 'Aircraft is required when aircraft registration is set',
      path: ['aircraft'],
    });
  }
}

/**
 * An entity field picked by id and its free-text fallback are mutually
 * exclusive — never both set at once, so a DB row can't end up with a real
 * FK and a stale custom string simultaneously.
 */
export function idOrCustomRefine(
  data: {
    aircraft?: unknown;
    aircraftCustom?: unknown;
    airline?: unknown;
    airlineCustom?: unknown;
  },
  ctx: z.RefinementCtx,
) {
  if (data.aircraft != null && data.aircraftCustom != null) {
    const message = "Aircraft can't be both picked and a custom name";
    ctx.addIssue({ code: 'custom', message, path: ['aircraft'] });
    ctx.addIssue({ code: 'custom', message, path: ['aircraftCustom'] });
  }
  if (data.airline != null && data.airlineCustom != null) {
    const message = "Airline can't be both picked and a custom name";
    ctx.addIssue({ code: 'custom', message, path: ['airline'] });
    ctx.addIssue({ code: 'custom', message, path: ['airlineCustom'] });
  }
}

export function locationAndDepartureRefine(
  data: {
    category: string;
    subcategory: string;
    customLocation?: string | null;
    locationAirport?: number | null;
    departure?: number;
    arrival?: number;
  },
  ctx: z.RefinementCtx,
) {
  if (isLocationRequired(data.category as PictureCategoryValue)) {
    if (data.customLocation == null && data.locationAirport == null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Custom location is required',
        path: ['customLocation'],
      });
      ctx.addIssue({
        code: 'custom',
        message: 'Location airport is required',
        path: ['locationAirport'],
      });
    }
  }

  if ((data.departure && !data.arrival) || (!data.departure && data.arrival)) {
    const message =
      'Both departure and arrival must be provided together or neither should be present.';
    ctx.addIssue({ code: 'custom', message, path: ['departure'] });
    ctx.addIssue({ code: 'custom', message, path: ['arrival'] });
  }
}
