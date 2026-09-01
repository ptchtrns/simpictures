import { z } from 'zod';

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
