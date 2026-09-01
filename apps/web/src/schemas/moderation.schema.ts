import z from 'zod';
import { USER_ROLES } from '@simpictures/shared';

export const updateUserRolesSchema = z.object({
  roles: z.array(z.enum(USER_ROLES)).max(USER_ROLES.length),
  hiddenBadgeRoles: z.array(z.enum(USER_ROLES)).max(USER_ROLES.length),
});

export type UpdateUserRolesInput = z.infer<typeof updateUserRolesSchema>;

/*
 * The IPs are sent back rather than re-derived server-side: the moderator
 * ticks which of the account's session IPs to block, and a shared address is
 * one they will usually leave alone.
 */
export const blocklistUserSchema = z.object({
  ips: z.array(z.string().max(100)).max(100),
  username: z.boolean(),
  email: z.boolean(),
  note: z.string().max(500).optional(),
});

export type BlocklistUserInput = z.infer<typeof blocklistUserSchema>;

/* Same shape the account holder is held to at sign-up. */
export const updateUserIdentitySchema = z.object({
  username: z
    .string()
    .min(3, { message: 'Username should be at least three characters long' })
    .max(20, { message: 'Username must be 20 or less characters long' })
    .refine((value) => /^[a-zA-Z0-9_]+$/.test(value), {
      message:
        'Username can only contain Latin letters (both big and small), numbers, and underscores (_)',
    }),
  email: z
    .email({ message: 'Incorrect e-mail' })
    .max(75, { message: 'E-mail must be 75 or less characters long' }),
});

export type UpdateUserIdentityInput = z.infer<typeof updateUserIdentitySchema>;

export const findUserSchema = z.object({
  identifier: z
    .string()
    .min(1, { message: 'Enter a username, ID or e-mail' })
    .max(255, { message: 'Identifier must be 255 or less characters long' }),
});

export type FindUserInput = z.infer<typeof findUserSchema>;
