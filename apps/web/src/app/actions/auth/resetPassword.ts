'use server';

import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import pgConnect from '@/lib/db/pgConnect';
import setPassword from '@/lib/services/setPassword';
import handleValidationError from '@/lib/utils/handleValidationError';
import { createErrorResponse } from '@/lib/utils/createResponse';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/services/requestInfo';
import { addEvent, hasTooManyAttempts } from '@/lib/services/securityEvents';

export type ResetPasswordPayload = {
  resetKey: string;
  platform: string;
  email: string;
  newPassword: string;
};

const allowedFields = ['newPassword'] as const;

export default async function resetPassword(payload: ResetPasswordPayload) {
  try {
    const { resetKey, platform, email, newPassword } = payload;

    const client = await pgConnect();

    const headersList = await headers();

    const { ip, location } = requestInfo(headersList);

    const blockedPreUser = await hasTooManyAttempts({
      ip,
      identifier: email,
      limit: 10,
      hours: 2,
    });

    if (blockedPreUser) {
      const supportUuid = await addEvent(
        {
          type: 'sign_in',
          successful: false,
          ip,
          location,
          platform,
          identifier: email,
          resultCode: 'rate_limited',
        },
        true,
      );
      return createErrorResponse(`Too many login attempts. ${supportUuid}`);
    }

    const user = (
      await client.query(
        `SELECT id, password_change_at, password, username FROM users WHERE email = $1 AND password_change_key = $2`,
        [email, resetKey],
      )
    ).rows[0];

    const Data = z.object({
      newPassword: z
        .string()
        .min(8, { message: 'Password should be at least 8 characters long' })
        .max(100, { message: 'Password must be 100 or less characters long' }),
      key: z.string().max(100, { message: 'Incorrect data' }),
      email: z
        .email({ message: 'Incorrect data' })
        .max(75, { message: 'Incorrect data' }),
    });

    if (!user) {
      return createErrorResponse('E-mail and key incorrect');
    }

    if (
      user.password_change_at &&
      Date.now() - new Date(user.password_change_at).getTime() >
        2 * 60 * 60 * 1000
    ) {
      // no more than two hours
      return createErrorResponse(
        'Key is too old. Please request password reset one more time.',
      );
    }

    const validation = Data.safeParse({
      newPassword: newPassword,
      key: resetKey,
      email: email,
    });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    const passwordMatches = await bcrypt.compare(newPassword, user.password);

    if (passwordMatches) {
      return createErrorResponse(undefined, {
        newPassword: 'New password should not be the same as the old one.',
      });
    }

    await setPassword(user.id, newPassword);
  } catch (error) {
    console.log('Unexpected error: ', error);
    return createErrorResponse('Unexpected error');
  }

  redirect('/auth/set-new-password/success');
}
