import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db/pool';
import setPassword from '@/services/auth/setPassword';
import handleValidationError from '@/lib/utils/handleValidationError';
import { ApiResponse } from '@/app/types/response';
import { requestInfo } from '@/lib/utils/requestInfo';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';

const allowedFields = ['newPassword'] as const;

export async function POST(request: NextRequest) {
  try {
    const { resetKey, platform, email, newPassword } = await request.json();
    const { ip, location } = requestInfo(request.headers);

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
      return NextResponse.json(
        {
          message: `Too many login attempts. ${supportUuid}`,
        } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const user = (
      await pool.query(
        `SELECT id, password_change_at, password, username FROM users WHERE email = $1 AND password_change_key = $2`,
        [email, resetKey],
      )
    ).rows[0];

    if (!user) {
      return NextResponse.json(
        { message: 'E-mail and key incorrect' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    if (
      user.password_change_at &&
      Date.now() - new Date(user.password_change_at).getTime() >
        2 * 60 * 60 * 1000
    ) {
      return NextResponse.json(
        {
          message:
            'Key is too old. Please request password reset one more time.',
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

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

    const validation = Data.safeParse({ newPassword, key: resetKey, email });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        {
          status: 400,
        },
      );
    }

    const passwordMatches = await bcrypt.compare(newPassword, user.password);

    if (passwordMatches) {
      return NextResponse.json(
        {
          fieldErrors: {
            newPassword: 'New password should not be the same as the old one.',
          },
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    await setPassword(user.id, newPassword);

    return NextResponse.json({} satisfies ApiResponse);
  } catch (error) {
    console.log('Unexpected error: ', error);
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
