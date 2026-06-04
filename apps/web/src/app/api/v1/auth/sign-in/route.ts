import { NextRequest, NextResponse } from 'next/server';
import { createNewSession } from '@/lib/services/auth/createNewSession';
import { z } from 'zod';
import pool from '@/lib/db/pool';
import bcrypt from 'bcryptjs';
import { get } from '@vercel/edge-config';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { addEvent, hasTooManyAttempts } from '@/lib/services/securityEvents';
import { requestInfo } from '@/lib/services/requestInfo';

const allowedFields = ['username', 'password'] as const;

export async function POST(request: NextRequest) {
  try {
    const sign_in_temporarily_disabled = (await get(
      'sign_in_temporarily_disabled',
    )) as boolean;
    if (sign_in_temporarily_disabled) {
      return NextResponse.json(createErrorResponse('Please try again later.'), {
        status: 400,
      });
    }

    if (await getSessionUser()) {
      return NextResponse.json(createErrorResponse('Already signed in.'), {
        status: 400,
      });
    }

    const { username, password, platform } = await request.json();
    const { ip, location } = requestInfo(request.headers);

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
      return NextResponse.json(
        createErrorResponse(`Too many login attempts. ${supportUuid}`),
        { status: 429 },
      );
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

    const validation = Data.safeParse({ platform, username, password });

    if (!validation.success) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'validation_failed',
      });
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(createErrorResponse(root, fieldErrors), {
        status: 400,
      });
    }

    const user = (
      await pool.query(
        `SELECT id, username, email, password, status FROM users WHERE username = $1 OR email = $1`,
        [username],
      )
    ).rows[0];

    if (!user) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'user_not_found',
      });
      return NextResponse.json(createErrorResponse('Incorrect credentials'), {
        status: 401,
      });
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
      return NextResponse.json(
        createErrorResponse(`Too many login attempts. ${supportUuid}`),
        { status: 429 },
      );
    }

    if (user.status === 'banned') {
      await addEvent({
        type: 'sign_in',
        successful: false,
        userId: user.id,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'banned',
      });
      return NextResponse.json(
        createErrorResponse(undefined, {
          username:
            'You were banned. Contact support@simpictures.com for more info.',
        }),
        { status: 403 },
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      await addEvent({
        type: 'sign_in',
        successful: false,
        userId: user.id,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'invalid_password',
      });
      return NextResponse.json(createErrorResponse('Incorrect credentials'), {
        status: 401,
      });
    }

    await createNewSession(user.id, platform);

    await addEvent({
      type: 'sign_in',
      successful: true,
      ip,
      location,
      platform,
      identifier: username,
      resultCode: 'signed_in',
    });

    return NextResponse.json({
      ...createResponse(undefined),
      redirectTo: `/member/${user.username}`,
    });
  } catch (e) {
    console.log('Failed to sign in', e);
    return NextResponse.json(createErrorResponse('Unexpected error.'), {
      status: 500,
    });
  }
}
