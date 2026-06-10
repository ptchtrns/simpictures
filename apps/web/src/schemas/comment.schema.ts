import { z } from 'zod';

export type CommentPayload = {
  comment: string;
  pictureId: number;
  replyId?: number;
  editId?: number;
};

export const commentSchema = z.object({
  comment: z
    .string()
    .min(2, { message: 'Comment should be at least two characters long' })
    .max(500, { message: 'Comment must be 500 or less characters long' }),
  pictureId: z.number(),
  replyId: z.number().optional(),
  editId: z.number().optional(),
});
