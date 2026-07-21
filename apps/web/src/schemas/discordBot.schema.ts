import { z } from 'zod';

export const discordQueueMessageSchema = z.object({
  discordQueueMessageId: z.string().nullable(),
});

export const discordQueueThreadSchema = z.object({
  discordQueueThreadUrl: z.string().nullable(),
});
