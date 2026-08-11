import { rejectionReasonIds } from '@simpictures/shared';
import { z } from 'zod';
import {
  aircraftRefine,
  locationAndDepartureRefine,
  pictureUploadBaseSchema,
} from './pictureBase.schema';
import { numericId, screenerNotesSchema } from './pictureShared.schema';

const screenerExtension = {
  picture: numericId(z.number().int().positive()),
  aircraft: numericId(z.number().int().positive().optional()),
  airline: numericId(z.number().int().positive().optional()),
  addons: z.array(numericId(z.number().int().positive())),
  screenerNotes: screenerNotesSchema,
};

export const editSchema = pictureUploadBaseSchema
  .omit({
    flightsim: true,
    license: true,
    crop: true,
    imageMimeType: true,
    aircraftCustom: true,
    airlineCustom: true,
  })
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
    aircraftCustom: true,
    airlineCustom: true,
  })
  .extend(screenerExtension)
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine);

export type AcceptSubmissionPayload = z.infer<typeof acceptSchema>;

export const rejectSchema = z.object({
  picture: numericId(z.number().int().positive()),
  screenerNotes: screenerNotesSchema,
  rejectionReasons: z
    .array(z.enum(rejectionReasonIds))
    .min(1, { message: 'Select at least one rejection reason' }),
});

export type RejectSubmissionPayload = z.infer<typeof rejectSchema>;

export const escalateSchema = z.object({
  picture: numericId(z.number().int().positive()),
  screenerNotes: screenerNotesSchema,
});

export type EscalateSubmissionPayload = z.infer<typeof escalateSchema>;

export const skipSchema = z.object({
  picture: numericId(z.number().int().positive()),
  screenerNotes: screenerNotesSchema,
});

export type SkipSubmissionPayload = z.infer<typeof skipSchema>;
