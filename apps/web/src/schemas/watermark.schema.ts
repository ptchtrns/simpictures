import { z } from 'zod';

export const watermarkConfigSchema = z.object({
  x: z.number(),
  y: z.number(),
  scale: z.number().min(1).max(100),
  opacity: z.number().min(0).max(50),
  variant: z.enum(['dark', 'white']),
});

export type WatermarkConfig = z.infer<typeof watermarkConfigSchema>;
