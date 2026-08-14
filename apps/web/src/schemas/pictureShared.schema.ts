import { CUSTOM_REJECTION_REASON_MAX_LENGTH } from '@simpictures/shared';
import { z } from 'zod';

/** Coerces a numeric-id field submitted as a string (form data) or number (JSON). */
export function numericId<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((v) => (typeof v === 'string' ? Number(v) : v), schema);
}

/**
 * Free-text fallback name for an entity field that's normally picked by id
 * (e.g. `aircraftCustom` alongside `aircraft`). Kept separate from the id
 * field so the two are never ambiguous on the wire or in the DB.
 */
export function customNameField(label: string) {
  return z
    .string()
    .min(2, { message: `${label} should be at least two characters long` })
    .max(100, { message: `${label} must be 100 or less characters long` })
    .optional()
    .nullable();
}

export const screenerNotesSchema = z.string().max(800, {
  message: 'Screener notes must be 800 or less characters long',
});

/*
 * Unlike screener notes this is written for the author, not for staff, so it
 * is kept short enough to read as a single bullet in the rejection panel and
 * email.
 */
export const customRejectionReasonSchema = z
  .string()
  .trim()
  .max(CUSTOM_REJECTION_REASON_MAX_LENGTH, {
    message: `Custom reason must be ${CUSTOM_REJECTION_REASON_MAX_LENGTH} or less characters long`,
  });
