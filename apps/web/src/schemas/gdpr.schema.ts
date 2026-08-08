import z from 'zod';

export const triggerGdprExportSchema = z.object({
  username: z
    .string()
    .min(2, { message: 'Login should be at least two characters long' })
    .max(75, { message: 'Login must be 75 or less characters long' }),
  passphrase: z
    .string()
    .min(1, { message: 'Passphrase is required' })
    .max(200, { message: 'Passphrase must be 200 or less characters long' }),
});

export type TriggerGdprExportInput = z.infer<typeof triggerGdprExportSchema>;

export const gdprDownloadSchema = z.object({
  key: z.uuid({ message: 'Incorrect data' }),
  password: z
    .string()
    .min(2, { message: 'Password should be at least two characters long' })
    .max(100, { message: 'Password must be 100 or less characters long' }),
  platform: z.string().max(500),
});

export const gdprIngestSchema = z.object({
  request_id: z.uuid(),
  processing_failed: z.boolean().optional(),
  failure_reason: z.string().max(1000).optional(),
});
