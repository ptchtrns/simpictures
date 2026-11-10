import {
  CUSTOM_REJECTION_REASON_ID,
  rejectionReasonIds,
} from '@simpictures/shared';
import { z } from 'zod';
import {
  aircraftRefine,
  locationAndDepartureRefine,
  pictureUploadBaseSchema,
} from './pictureBase.schema';
import {
  customRejectionReasonSchema,
  numericId,
  screenerNotesSchema,
} from './pictureShared.schema';

const screenerExtension = {
  picture: numericId(z.number().int().positive()),
  aircraft: numericId(z.number().int().positive().optional()),
  airline: numericId(z.number().int().positive().optional()),
  addons: z.array(numericId(z.number().int().positive())),
  screenerNotes: screenerNotesSchema,
  // Admins only, accept or reject: the decision is final at once
  force: z.boolean().optional(),
};

// The screener's view of the picture metadata, saved by accept, escalate and
// edit so a vote never drops their corrections. Reject and skip don't save
// it, so neither is blocked by fields left invalid or unresolved.
export const screeningMetadataSchema = pictureUploadBaseSchema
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

export type ScreeningMetadataPayload = z.infer<typeof screeningMetadataSchema>;

// Field names the metadata routes report validation errors on.
export const screeningMetadataFields = [
  'picture',
  'aircraft',
  'aircraftReg',
  'airline',
  'departure',
  'arrival',
  'flightNumber',
  'callsign',
  'blockTime',
  'category',
  'subcategory',
  'locationAirport',
  'customLocation',
  'description',
  'addons',
  'screenerNotes',
] as const;

export const rejectSchema = z
  .object({
    picture: numericId(z.number().int().positive()),
    screenerNotes: screenerNotesSchema,
    rejectionReasons: z
      .array(z.enum(rejectionReasonIds))
      .min(1, { message: 'Select at least one rejection reason' }),
    customReason: customRejectionReasonSchema.optional(),
    // Senior screeners on escalated pictures: leave the earlier rejections'
    // grounds out, so only the reasons given here reach the author.
    ignoreOtherReasons: z.boolean().optional(),
    // Admins only: the rejection is final at once
    force: z.boolean().optional(),
  })
  // The 'custom' reason is only a marker for the text that goes with it, so
  // one without the other is never a complete rejection.
  .superRefine((data, ctx) => {
    const wantsCustom = data.rejectionReasons.includes(
      CUSTOM_REJECTION_REASON_ID,
    );
    if (wantsCustom && !data.customReason) {
      ctx.addIssue({
        code: 'custom',
        path: ['customReason'],
        message: 'Write the custom rejection reason',
      });
    }
  });

export type RejectSubmissionPayload = z.infer<typeof rejectSchema>;

export const skipSchema = z.object({
  picture: numericId(z.number().int().positive()),
  screenerNotes: screenerNotesSchema,
});

export type SkipSubmissionPayload = z.infer<typeof skipSchema>;
