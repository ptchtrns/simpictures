import z from 'zod';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';

export const signInSchema = z.object({
  platform: z.string().max(500),
  username: z
    .string()
    .min(2, { message: 'Login should be at least two characters long' })
    .max(75, { message: 'Login must be 75 or less characters long' }),
  password: z
    .string()
    .min(2, { message: 'Password should be at least two characters long' })
    .max(100, { message: 'Password must be 100 or less characters long' }),
});

export const signUpSchema = z.object({
  platform: z.string().max(500),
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
  password: z
    .string()
    .min(8, { message: 'Password should be at least 8 characters long' })
    .max(100, { message: 'Password must be 100 or less characters long' }),
  agree: z.literal(true).refine((val) => val === true, {
    message: 'You must check this checkbox',
  }),
});

export const sendResetLinkSchema = z.object({
  email: z
    .email({ message: 'Incorrect e-mail' })
    .max(75, { message: 'E-mail must be 75 or less characters long' }),
});

export const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, { message: 'Password should be at least 8 characters long' })
    .max(100, { message: 'Password must be 100 or less characters long' }),
  key: z.string().max(100, { message: 'Incorrect data' }),
  email: z
    .email({ message: 'Incorrect data' })
    .max(75, { message: 'Incorrect data' }),
});

export const emailConfirmSchema = z.object({
  email: z.email().min(2).max(75),
  emailKey: z.string().min(3).max(100),
});

/*
 * Only the outer shape of a WebAuthn response, @simplewebauthn/server checks
 * the rest when verifying it.
 */
export const webauthnResponseSchema = <T>() =>
  z
    .looseObject({
      id: z.string().min(1).max(1024),
      rawId: z.string().min(1).max(1024),
      type: z.literal('public-key'),
      response: z.looseObject({}),
      clientExtensionResults: z.looseObject({}),
    })
    .transform((value) => value as unknown as T);

export const twoFactorSchema = z.union([
  z.object({ response: webauthnResponseSchema<AuthenticationResponseJSON>() }),
  z.object({ recoveryCode: z.string().min(1).max(50) }),
]);

export const googleSignUpSchema = signUpSchema
  .pick({ username: true, agree: true })
  .extend({ newsletter: z.boolean().optional() });
