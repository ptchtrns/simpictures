import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { sendResetLinkEmail } from '@/lib/services/emailService';
import pool from '@/lib/db/pool';
import handleValidationError from '@/lib/utils/handleValidationError';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';
import { addEvent } from '@/lib/services/securityEvents';
import { requestInfo } from '@/lib/services/requestInfo';

const allowedFields = ['email'] as const;

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    const Data = z.object({
      email: z
        .email({ message: 'Incorrect e-mail' })
        .max(75, { message: 'E-mail must be 75 or less characters long' }),
    });

    const validation = Data.safeParse({ email });

    if (!validation.success) {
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
        `SELECT id, username, password_change_at, status FROM users WHERE email = $1`,
        [email],
      )
    ).rows[0];

    if (!user) {
      return NextResponse.json(
        createErrorResponse(undefined, {
          email: 'No user with such e-mail found',
        }),
        { status: 400 },
      );
    }

    if (
      (user.password_change_at &&
        Date.now() - new Date(user.password_change_at).getTime() <
          2 * 60 * 60 * 1000) ||
      user.status === 'banned'
    ) {
      return NextResponse.json(createErrorResponse('Please try again later'), {
        status: 429,
      });
    }

    const resetKey = uuidv4();

    await sendResetLinkEmail({
      recipientEmail: email,
      recipientUsername: user.username,
      resetKey,
    });

    await pool.query(
      `UPDATE users SET password_change_key = $1, password_change_at = NOW() WHERE id = $2`,
      [resetKey, user.id],
    );

    const { ip, location } = requestInfo(request.headers);

    await addEvent({
      type: 'password_reset_request',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: 'sent',
    });

    return NextResponse.json({
      ...createResponse(undefined),
      redirectTo: '/auth/password-reset/success',
    });
  } catch (error) {
    console.log('Error setting a new password reset key: ', error);
    return NextResponse.json(
      createErrorResponse('Error setting a new password reset key'),
      { status: 500 },
    );
  }
}
