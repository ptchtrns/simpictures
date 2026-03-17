'use server';

import { v4 as uuidv4 } from 'uuid';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createNewSession } from '../../../lib/services/auth/createNewSession';
import { headers } from 'next/headers';
import { sendConfirmEmailLink } from '@/lib/services/emailService';
import pgConnect from '@/lib/db/pgConnect';
import setPassword from '@/lib/services/setPassword';
import { get } from '@vercel/edge-config';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import discordLogger from '@/lib/services/discordLogger';
import { requestInfo } from '@/lib/services/requestInfo';
import { createErrorResponse } from '@/lib/utils/createResponse';
import { addEvent, hasTooManyAttempts } from '@/lib/services/securityEvents';

export type SignUpPayload = {
  username: string;
  email: string;
  password: string;
  agree: boolean;
  newsletter: boolean;
  platform: string;
};

const allowedFields = [
  'username',
  'email',
  'password',
  'agree',
  'newsletter',
] as const;

export async function signUp(payload: SignUpPayload) {
  const sign_up_temporarily_disabled = (await get(
    'sign_up_temporarily_disabled',
  )) as boolean;
  if (sign_up_temporarily_disabled) {
    return createErrorResponse('Please try again later.');
  }

  try {
    const client = await pgConnect();

    if (await getSessionUser()) {
      return createErrorResponse('You are already signed in');
    }

    const { platform, username, email, password, agree, newsletter } = payload;

    const headersList = await headers();

    const { ip, location } = requestInfo(headersList);

    const lowerCaseEmail = email.toLowerCase();

    const tooManyAttempts = await hasTooManyAttempts({
      ip,
      identifier: username,
      limit: 10,
      hours: 2,
    });

    if (tooManyAttempts) {
      const supportUuid = await addEvent(
        {
          type: 'sign_up',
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
        .min(3, {
          message: 'Username should be at least three characters long',
        })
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

    const validation = Data.safeParse({
      platform: platform,
      ip: ip,
      username: username,
      email: lowerCaseEmail,
      password: password,
      agree: agree,
    });

    if (!validation.success) {
      await addEvent({
        type: 'sign_up',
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

    const usernameBan = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM blocklist WHERE type = 'username' AND LOWER(value) = LOWER($1)) AS exists`,
        [username],
      )
    ).rows[0]['exists'];

    if (usernameBan) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'invalid_username',
      });
      return createErrorResponse(undefined, {
        username: 'This username is unavailable',
      });
    }

    const emailBan = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM blocklist WHERE type = 'email' AND LOWER(value) = LOWER($1)) AS exists`,
        [lowerCaseEmail],
      )
    ).rows[0]['exists'];

    if (emailBan) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'invalid_email',
      });
      return createErrorResponse(undefined, {
        email: 'This e-mail is unavailable',
      });
    }

    const userUsername = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM users WHERE username = $1) AS exists, id FROM users WHERE username = $1`,
        [username],
      )
    ).rows[0]['exists'];

    if (userUsername) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        userId: userUsername.id,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'invalid_username',
      });
      return createErrorResponse(undefined, {
        username: 'This username is unavailable',
      });
    }

    const userEmail = (
      await client.query(
        `SELECT EXISTS (SELECT 1 FROM users WHERE email = $1) AS exists, id FROM users WHERE email = $1`,
        [lowerCaseEmail],
      )
    ).rows[0]['exists'];

    if (userEmail) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        userId: userEmail.id,
        ip: ip,
        location: location,
        platform: platform,
        identifier: username,
        resultCode: 'invalid_email',
      });
      return createErrorResponse(undefined, {
        email: 'This e-mail is unavailable',
      });
    }

    const emailKey = uuidv4();

    await sendConfirmEmailLink({
      emailKey,
      recipientEmail: lowerCaseEmail,
      recipientUsername: username,
    });

    const newUser = (
      await client.query(
        `
        INSERT INTO users (
          username, email, password, email_verify_key, password_change_key,
          password_change_at, quick_bio, bio, newsletter, home_airport_id,
          pfp, pfp_preview_hash, banner, banner_preview_hash, status, agree
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
        ) RETURNING id;
      `,
        [
          username,
          lowerCaseEmail,
          '',
          emailKey,
          null, // password_change_key
          null, // password_change_at
          '', // quick_bio
          '', // bio
          newsletter, // newsletter
          null, // home_airport_id
          null, // pfp
          null, // pfp_preview_hash
          '#ffffff', // banner
          null, // banner_preview_hash
          'unverified', // status
          agree, // agree
        ],
      )
    ).rows[0];

    await setPassword(newUser.id, password);

    await createNewSession(newUser.id, platform);

    await addEvent({
      type: 'sign_up',
      successful: true,
      ip: ip,
      location: location,
      platform: platform,
      identifier: username,
      resultCode: 'signed_up',
    });

    await discordLogger(
      'User signed up',
      `[${username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${username}) signed up on the platform`,
    );
  } catch (e) {
    console.log(e);
    return createErrorResponse('Unexpected error.');
  }

  redirect('/auth/set-up');
}
