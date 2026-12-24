import { z } from 'zod';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';
import { isHexColor } from '@/lib/utils/isHexColor';
import { webauthnResponseSchema } from './auth.schema';

const notificationOptionSettingSchema = z.enum([
  'none',
  'panel',
  'email',
  'all',
]);

export const notificationSettingsSchema = z.object({
  submission_accepted: notificationOptionSettingSchema,
  submission_rejected: notificationOptionSettingSchema,
  picture_highlighted: notificationOptionSettingSchema,
  comments: notificationOptionSettingSchema,
  picture_likes: notificationOptionSettingSchema,
  comment_likes: notificationOptionSettingSchema,
  replies: notificationOptionSettingSchema,
  reports: notificationOptionSettingSchema,
  sign_ins: notificationOptionSettingSchema,
});

export type NotificationSettingsPayload = z.infer<
  typeof notificationSettingsSchema
>;

const cropSchema = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
});

export const updateProfileSchema = z
  .object({
    quickBio: z
      .string()
      .max(50, { message: 'Quick bio must be 50 or less characters long' }),
    bio: z
      .string()
      .max(500, { message: 'Bio must 500 or less characters long' }),
    homeAirport: z.number().nullable(),
    pfpCrop: cropSchema
      .refine((crop) => Math.abs(crop.width / crop.height - 1 / 1) < 0.01, {
        message: 'Crop ratio is not allowed.',
      })
      .nullish(),
    pfpMimeType: z
      .enum(['image/jpeg', 'image/png'], {
        message: 'Only JPG and PNG files are allowed',
      })
      .nullish(),
    removePfp: z.boolean().nullish(),
    bannerMode: z.enum(['image', 'color']).nullish(),
    // Stored in the same column as an image key, so anything but a color would
    // be taken for the key of someone's banner.
    bannerColor: z
      .string()
      .refine(isHexColor, {
        message: 'Banner color must be a 6 or 8 digit hex color',
      })
      .nullish(),
    bannerCrop: cropSchema
      .refine((crop) => Math.abs(crop.width / crop.height - 5 / 2) < 0.01, {
        message: 'Crop ratio is not allowed.',
      })
      .nullish(),
    bannerMimeType: z
      .enum(['image/jpeg', 'image/png'], {
        message: 'Only JPG and PNG files are allowed',
      })
      .nullish(),
    // Discards an upload that is still being processed and puts the image that
    // is live back in charge.
    cancelPfpUpload: z.boolean().nullish(),
    cancelBannerUpload: z.boolean().nullish(),
  })
  .superRefine((data, ctx) => {
    if (data.bannerMode === 'color' && !data.bannerColor) {
      ctx.addIssue({
        code: 'custom',
        message: 'Banner color is required',
        path: ['bannerColor'],
      });
    }
    if (!!data.bannerCrop !== !!data.bannerMimeType) {
      ctx.addIssue({
        code: 'custom',
        message: 'bannerCrop and bannerMimeType must be provided together',
        path: [data.bannerCrop ? 'bannerMimeType' : 'bannerCrop'],
      });
    }
    if (!!data.pfpCrop !== !!data.pfpMimeType) {
      ctx.addIssue({
        code: 'custom',
        message: 'pfpCrop and pfpMimeType must be provided together',
        path: [data.pfpCrop ? 'pfpMimeType' : 'pfpCrop'],
      });
    }
  });

export type UpdateProfilePayload = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  oldPassword: z
    .string()
    .max(100, { message: 'Password must be 100 or less characters long' }),
  newPassword: z
    .string()
    .min(8, { message: 'Password should be at least 8 characters long' })
    .max(100, { message: 'Password must be 100 or less characters long' }),
});

export const addPasskeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: 'Name is required' })
    .max(50, { message: 'Name must be 50 or less characters long' }),
  response: webauthnResponseSchema<RegistrationResponseJSON>(),
});
