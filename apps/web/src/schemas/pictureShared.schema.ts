import { z } from 'zod';

/** Coerces a numeric-id field submitted as a string (form data) or number (JSON). */
export function numericId<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((v) => (typeof v === 'string' ? Number(v) : v), schema);
}

/**
 * A field that's either a picked entity id or a free-text "Custom: ..." name.
 * Used by both `aircraft` and `airline`, which only differ in length limits,
 * required-ness, and whether the id side carries a custom message.
 */
export function customOrIdField(label: string, idMessage?: string) {
  return z.preprocess(
    (v) => (typeof v === 'string' && !v.startsWith('Custom: ') ? Number(v) : v),
    z.union([
      z
        .string()
        .min(2, {
          message: `${label} should be at least two characters long`,
        })
        .max(100, {
          message: `${label} must be 100 or less characters long`,
        }),
      idMessage
        ? z.number().int().positive({ message: idMessage })
        : z.number().int().positive(),
    ]),
  );
}

export const screenerNotesSchema = z.string().max(800, {
  message: 'Screener notes must be 800 or less characters long',
});
