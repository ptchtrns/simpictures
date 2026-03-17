'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { sendResetLinkEmail } from '@/lib/services/emailService';
import pgConnect from '@/lib/db/pgConnect';
import handleValidationError from '@/lib/utils/handleValidationError';
import { createErrorResponse } from '@/lib/utils/createResponse';
import { addEvent } from '@/lib/services/securityEvents';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/services/requestInfo';

export type ResetLinkPayload = {
  email: string;
};

const allowedFields = ['email'] as const;

export default async function sendResetLink(payload: ResetLinkPayload) {
  try {
    const client = await pgConnect();
    const { email } = payload;

    const Data = z.object({
      email: z
        .email({ message: 'Incorrect e-mail' })
        .max(75, { message: 'E-mail must be 75 or less characters long' }),
    });

    const validation = Data.safeParse({
      email: email,
    });

    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return createErrorResponse(root, fieldErrors);
    }

    const user = (
      await client.query(
        `SELECT id, username, password_change_at, status FROM users WHERE email = $1`,
        [email],
      )
    ).rows[0];

    if (!user) {
      return createErrorResponse(undefined, {
        email: 'No user with such e-mail found',
      });
    }

    // TODO: cooldown by ip

    if (
      (user.password_change_at &&
        Date.now() - new Date(user.password_change_at).getTime() <
          2 * 60 * 60 * 1000) ||
      user.status === 'banned'
    ) {
      return createErrorResponse('Please try again later');
    }

    const resetKey = uuidv4();

    await sendResetLinkEmail({
      recipientEmail: email,
      recipientUsername: user.username,
      resetKey,
    });

    await client.query(
      `UPDATE users SET password_change_key = $1, password_change_at = NOW() WHERE id = $2`,
      [resetKey, user.id],
    );

    const { ip, location } = requestInfo(await headers());

    await addEvent({
      type: 'password_reset_request',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: 'sent',
    });
  } catch (error) {
    console.log('Error setting a new password reset key: ', error);
    return createErrorResponse('Error setting a new password reset key');
  }
  redirect('/auth/password-reset/success');
}
