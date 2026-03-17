'use server';

import { createNewSession } from '@/lib/services/auth/createNewSession';
import { z } from 'zod';
import { headers } from 'next/headers';
import pgConnect from '@/lib/db/pgConnect';
import bcrypt from 'bcryptjs';
import { get } from '@vercel/edge-config';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import { createErrorResponse } from '@/lib/utils/createResponse';
import { redirect } from 'next/navigation';
import { addEvent, hasTooManyAttempts } from '@/lib/services/securityEvents';
import { requestInfo } from '@/lib/services/requestInfo';

export type SignInPayload = {
  username: string;
  password: string;
  platform: string;
};

const allowedFields = ['username', 'password'] as const;

export async function signIn(payload: SignInPayload) {
  let usernameToRedirect;

  try {
    const sign_in_temporarily_disabled = (await get(
      'sign_in_temporarily_disabled',
    )) as boolean;
    if (sign_in_temporarily_disabled) {
      return createErrorResponse('Please try again later.');
    }

    if (await getSessionUser()) {
      return createErrorResponse('Already signed in.');
    }

    const client = await pgConnect();

    const { username, password, platform } = payload;

    const headersList = await headers();

    const { ip, location } = requestInfo(headersList);

    const blockedPreUser = await hasTooManyAttempts({
      ip,
      identifier: username,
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
          identifier: username,
          resultCode: 'rate_limited',
        },
        true,
      );
      return createErrorResponse(`Too many login attempts. ${supportUuid}`);
    }

    const Data = z.object({
      platform: z.string().max(100),
      username: z
        .string()
        .min(2, { message: 'Login should be at least two characters long' })
        .max(75, { message: 'Login must be 75 or less characters long' }),
      password: z
        .string()
        .min(2, { message: 'Password should be at least two characters long' })
        .max(100, { message: 'Password must be 100 or less characters long' }),
    });

    const validation = Data.safeParse({
      platform: platform,
      username: username,
      password: password,
    });

    if (!validation.success) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'validation_failed',
      });
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    // Check if user exists
    const user = (
      await client.query(
        `SELECT id, username, email, password, status FROM users WHERE username = $1 OR email = $1`,
        [username],
      )
    ).rows[0];

    if (!user) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'user_not_found',
      });
      return createErrorResponse('Incorrect credentials');
    }

    const blockedWithUser = await hasTooManyAttempts({
      ip,
      userId: user.id,
      identifier: username,
      limit: 10,
      hours: 2,
    });

    if (blockedWithUser) {
      const supportUuid = await addEvent(
        {
          type: 'sign_in',
          successful: false,
          userId: user.id,
          ip,
          location,
          platform,
          identifier: username,
          resultCode: 'rate_limited',
        },
        true,
      );
      return createErrorResponse(`Too many login attempts. ${supportUuid}`);
    }

    if (user.status === 'banned') {
      await addEvent({
        type: 'sign_in',
        successful: false,
        userId: user.id,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'banned',
      });
      return createErrorResponse(undefined, {
        username:
          'You were banned. Contact support@simpictures.com for more info.',
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        userId: user.id,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'invalid_password',
      });
      return createErrorResponse('Incorrect credentials');
    }

    await createNewSession(user.id, platform);

    await addEvent({
      type: 'sign_in',
      successful: true,
      ip: ip,
      location: location,
      platform: platform,
      identifier: username,
      resultCode: 'signed_in',
    });

    usernameToRedirect = user.username;
  } catch (e) {
    console.log('Failed to sign in', e);
    return createErrorResponse('Unexpected error.');
  }

  redirect(`/member/${usernameToRedirect}`);
}
