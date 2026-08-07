import { getSubcategoryOptions } from '@/lib/utils/pictureCategoryFields';
import { z } from 'zod';
import { pictureUploadBaseSchema } from './pictureBase.schema';
import { numericId } from './pictureShared.schema';

/*
 * Categorization backfill: only the category/subcategory pair, since the
 * pictures it runs over are already published and screened. Temporary, along
 * with the rest of the tool.
 */
export const categorizeSchema = pictureUploadBaseSchema
  .pick({ category: true, subcategory: true })
  .extend({
    picture: numericId(z.number().int().positive()),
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
