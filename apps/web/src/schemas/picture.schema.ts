import {
  getRatioInfo,
  pictureCategories,
  PictureCategoryValue,
  rejectionReasonIds,
} from '@simpictures/shared';
import {
  getSubcategoryOptions,
  isAircraftRequired,
  isLocationRequired,
  pictureCategoryValues,
} from '@/lib/utils/pictureCategoryFields';
import { z } from 'zod';

export const watermarkConfigSchema = z.object({
  x: z.number(),
  y: z.number(),
  scale: z.number().min(1).max(100),
  opacity: z.number(),
  variant: z.enum(['dark', 'white']),
});

export type WatermarkConfig = z.infer<typeof watermarkConfigSchema>;

export const pictureUploadBaseSchema = z.object({
  flightsim: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number({ error: 'Flight simulator is required' }).int().positive(),
  ),
  category: z.enum(pictureCategoryValues, { message: 'Category is required' }),
  subcategory: z.enum(
    pictureCategories.flatMap((cat) =>
      cat.subcategories.map((sub) => sub.value),
    ),
    { message: 'Subcategory is incorrect' },
  ),
  aircraft: z.preprocess(
    (v) => (typeof v === 'string' && !v.startsWith('Custom: ') ? Number(v) : v),
    z
      .union([
        z
          .string()
          .min(2, {
            message: 'Aircraft should be at least two characters long',
          })
          .max(100, {
            message: 'Aircraft must be 100 or less characters long',
          }),
        z.number().int().positive({ message: 'Aircraft is required' }),
      ])
      .optional()
      .nullable(),
  ),
  aircraftReg: z
    .string()
    .max(10, {
      message:
        'Aircraft registration number must be 10 or less characters long',
    })
    .optional(),
  airline: z.preprocess(
    (v) => (typeof v === 'string' && !v.startsWith('Custom: ') ? Number(v) : v),
    z
      .union([
        z
          .string()
          .min(2, {
            message: 'Airline should be at least two characters long',
          })
          .max(100, {
            message: 'Airline must be 100 or less characters long',
          }),
        z.number().int().positive(),
      ])
      .optional(),
  ),
  departure: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number().int().positive().optional(),
  ),
  arrival: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number().int().positive().optional(),
  ),
  flightNumber: z.string().max(8, {
    message: 'Flight number must be 8 or less characters long',
  }),
  callsign: z
    .string()
    .max(10, { message: 'Callsign must be 10 or less characters long' }),
  blockTime: z.string().regex(/^[0-9]{4}$/, {
    message: 'Block time must be exactly 4 digits long (0-9)',
  }),
  locationAirport: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number().int().positive().nullish(),
  ),
  customLocation: z
    .string()
    .max(100, { message: 'Location must be 100 or less characters long' })
    .nullish(),
  addons: z.array(
    z.preprocess(
      (v) => {
        if (typeof v !== 'string') return v;
        const n = Number(v);
        return Number.isNaN(n) ? v : n;
      },
      z.union([
        z
          .string()
          .min(2, {
            message: 'Addon name must be 2 or more characters long',
          })
          .max(100, {
            message: 'Addon name must be 100 or less characters long',
          }),
        z.number().int().positive(),
      ]),
    ),
  ),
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
  data: { category: string; aircraft?: unknown; aircraftReg?: string | null },
  ctx: z.RefinementCtx,
) {
  if (isAircraftRequired(data.category as PictureCategoryValue)) {
    if (!data.aircraft) {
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

  if (data.aircraft && !data.aircraftReg) {
    ctx.addIssue({
      code: 'custom',
      message: 'Aircraft registration is required when aircraft is set',
      path: ['aircraftReg'],
    });
  }
  if (!data.aircraft && data.aircraftReg) {
    ctx.addIssue({
      code: 'custom',
      message: 'Aircraft is required when aircraft registration is set',
      path: ['aircraft'],
    });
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

export const pictureSubmitSchema = pictureUploadBaseSchema
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine)
  .transform((data) => {
    const aspectRatio = getRatioInfo(data.crop.width / data.crop.height).ratio;

    return { ...data, aspectRatio };
  });

export type PictureSubmitPayload = z.infer<typeof pictureSubmitSchema>;

export const pictureUploadSchema = pictureUploadBaseSchema
  .pick({ crop: true, imageMimeType: true })
  .transform((data) => {
    const aspectRatio = getRatioInfo(data.crop.width / data.crop.height).ratio;

    return { ...data, aspectRatio };
  });

export type PictureUploadPayload = z.infer<typeof pictureUploadSchema>;

/*
 * Block time is optional everywhere: not every flight has (or needs) one
 * recorded, so neither draft saves nor queue submission should require it.
 */
const optionalBlockTimeSchema = z
  .union([pictureUploadBaseSchema.shape.blockTime, z.literal('')])
  .nullish();

/*
 * Draft save: the picture already exists (created at the initial image
 * upload step), so no crop/imageMimeType here. Fields that are required for
 * queue submission are relaxed to optional/nullable, since a draft can be
 * saved half-filled.
 */
export const pictureDraftSchema = pictureUploadBaseSchema
  .omit({ crop: true, imageMimeType: true })
  .extend({
    flightsim: pictureUploadBaseSchema.shape.flightsim.nullish(),
    category: pictureUploadBaseSchema.shape.category.nullish(),
    subcategory: pictureUploadBaseSchema.shape.subcategory.nullish(),
    blockTime: optionalBlockTimeSchema,
    license: pictureUploadBaseSchema.shape.license.nullish(),
  });

export type PictureDraftPayload = z.infer<typeof pictureDraftSchema>;

/*
 * Queue submission: same shape as the original upload's metadata half, minus
 * crop/imageMimeType which were already resolved at the initial upload step.
 */
export const pictureQueueSchema = pictureUploadBaseSchema
  .omit({ crop: true, imageMimeType: true })
  .extend({
    blockTime: optionalBlockTimeSchema,
  })
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine);

export type PictureQueuePayload = z.infer<typeof pictureQueueSchema>;

const screenerExtension = {
  picture: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number().int().positive(),
  ),
  aircraft: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number().int().positive().optional(),
  ),
  airline: z.preprocess(
    (v) => (typeof v === 'string' ? Number(v) : v),
    z.number().int().positive().optional(),
  ),
  addons: z.array(
    z.preprocess(
      (v) => (typeof v === 'string' ? Number(v) : v),
      z.number().int().positive(),
    ),
  ),
  screenerNotes: z.string().max(800, {
    message: 'Screener notes must be 800 or less characters long',
  }),
};

export const editSchema = pictureUploadBaseSchema
  .omit({ flightsim: true, license: true, crop: true, imageMimeType: true })
  .extend(screenerExtension)
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine);

export type EditSubmissionPayload = z.infer<typeof editSchema>;

export const acceptSchema = pictureUploadBaseSchema
  .omit({
    flightsim: true,
    license: true,
    crop: true,
    imageMimeType: true,
    addons: true,
  })
  .extend(screenerExtension)
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine);

export type AcceptSubmissionPayload = z.infer<typeof acceptSchema>;

export const rejectSchema = z.object({
  picture: z.number(),
  screenerNotes: z.string().max(800, {
    message: 'Screener notes must be 800 or less characters long',
  }),
  rejectionReasons: z
    .array(z.enum(rejectionReasonIds))
    .min(1, { message: 'Select at least one rejection reason' }),
});

export type RejectSubmissionPayload = z.infer<typeof rejectSchema>;

export const escalateSchema = z.object({
  picture: z.number(),
  screenerNotes: z.string().max(800, {
    message: 'Screener notes must be 800 or less characters long',
  }),
});

export type EscalateSubmissionPayload = z.infer<typeof escalateSchema>;

export const skipSchema = z.object({
  picture: z.number(),
  screenerNotes: z.string().max(800, {
    message: 'Screener notes must be 800 or less characters long',
  }),
});

export type SkipSubmissionPayload = z.infer<typeof skipSchema>;

/*
 * Categorization backfill: only the category/subcategory pair, since the
 * pictures it runs over are already published and screened. Temporary, along
 * with the rest of the tool.
 */
export const categorizeSchema = pictureUploadBaseSchema
  .pick({ category: true, subcategory: true })
  .extend({
    picture: z.preprocess(
      (v) => (typeof v === 'string' ? Number(v) : v),
      z.number().int().positive(),
    ),
  })
  .superRefine((data, ctx) => {
    const subcategories = getSubcategoryOptions(data.category);
    if (!subcategories.some((sub) => sub.value === data.subcategory)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Subcategory does not belong to the selected category',
        path: ['subcategory'],
      });
    }
  });

export type CategorizePicturePayload = z.infer<typeof categorizeSchema>;

export const highlightVoteSchema = z.object({
  vote: z.enum(['for', 'against']),
  message: z
    .string()
    .trim()
    .max(800, { message: 'Message must be 800 or less characters long' })
    .optional(),
});

export type HighlightVotePayload = z.infer<typeof highlightVoteSchema>;

export const highlightDecisionSchema = z.object({
  decision: z.enum(['highlighted', 'declined']),
});

export type HighlightDecisionPayload = z.infer<typeof highlightDecisionSchema>;
