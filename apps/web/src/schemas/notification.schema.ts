import { z } from 'zod';

export const viewNotificationsSchema = z.object({
  id: z.number().int().positive().optional(),
});

export type ViewNotificationsPayload = z.infer<typeof viewNotificationsSchema>;
