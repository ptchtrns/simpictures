import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { createNewSession } from '@/services/auth/createNewSession';
import { sendConfirmEmailLink } from '@/services/email.service';
import pool from '@/lib/db/pool';
import setPassword from '@/services/auth/setPassword';
import { get } from '@vercel/edge-config';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import discordLogger from '@/services/discordLogger.service';
import { requestInfo } from '@/lib/utils/requestInfo';
import { ApiResponse } from '@/app/types/response';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';

const allowedFields = [
  'username',
  'email',
  'password',
  'agree',
  'newsletter',
] as const;

export async function POST(request: NextRequest) {
  const sign_up_temporarily_disabled = (await get(
    'sign_up_temporarily_disabled',
  )) as boolean;
  if (sign_up_temporarily_disabled) {
    return NextResponse.json(
      { message: 'Please try again later.' } satisfies ApiResponse,
      { status: 400 },
    );
  }

  try {
    if (await getSessionUser()) {
      return NextResponse.json(
        { message: 'You are already signed in' } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const { platform, username, email, password, agree, newsletter } =
      await request.json();
    const { ip, location } = requestInfo(request.headers);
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
      return NextResponse.json(
        {
          message: `Too many login attempts. ${supportUuid}`,
        } satisfies ApiResponse,
        { status: 429 },
      );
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
      platform,
      ip,
      username,
      email: lowerCaseEmail,
      password,
      agree,
    });

    if (!validation.success) {
      await addEvent({
        type: 'sign_up',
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
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        {
          status: 400,
        },
      );
    }

    const usernameBan = (
      await pool.query(
        `SELECT EXISTS (SELECT 1 FROM blocklist WHERE type = 'username' AND LOWER(value) = LOWER($1)) AS exists`,
        [username],
      )
    ).rows[0]['exists'];

    if (usernameBan) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'invalid_username',
      });
      return NextResponse.json(
        {
          fieldErrors: { username: 'This username is unavailable' },
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const emailBan = (
      await pool.query(
        `SELECT EXISTS (SELECT 1 FROM blocklist WHERE type = 'email' AND LOWER(value) = LOWER($1)) AS exists`,
        [lowerCaseEmail],
      )
    ).rows[0]['exists'];

    if (emailBan) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'invalid_email',
      });
      return NextResponse.json(
        {
          fieldErrors: { email: 'This e-mail is unavailable' },
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const userUsername = (
      await pool.query(
        `SELECT EXISTS (SELECT 1 FROM users WHERE username = $1) AS exists, id FROM users WHERE username = $1`,
        [username],
      )
    ).rows[0]['exists'];

    if (userUsername) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        userId: userUsername.id,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'invalid_username',
      });
      return NextResponse.json(
        {
          fieldErrors: { username: 'This username is unavailable' },
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const userEmail = (
      await pool.query(
        `SELECT EXISTS (SELECT 1 FROM users WHERE email = $1) AS exists, id FROM users WHERE email = $1`,
        [lowerCaseEmail],
      )
    ).rows[0]['exists'];

    if (userEmail) {
      await addEvent({
        type: 'sign_up',
        successful: false,
        userId: userEmail.id,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: 'invalid_email',
      });
      return NextResponse.json(
        {
          fieldErrors: { email: 'This e-mail is unavailable' },
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const emailKey = uuidv4();

    await sendConfirmEmailLink({
      emailKey,
      recipientEmail: lowerCaseEmail,
      recipientUsername: username,
    });

    const newUser = (
      await pool.query(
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
          null,
          null,
          '',
          '',
          newsletter,
          null,
          null,
          null,
          '#ffffff',
          null,
          'unverified',
          agree,
        ],
      )
    ).rows[0];

    await setPassword(newUser.id, password);
    await createNewSession(newUser.id, platform);

    await addEvent({
      type: 'sign_up',
      successful: true,
      ip,
      location,
      platform,
      identifier: username,
      resultCode: 'signed_up',
    });

    await discordLogger(
      'User signed up',
      `[${username}](${process.env.NEXT_PUBLIC_BASE_URL}/member/${username}) signed up on the platform`,
    );

    return NextResponse.json({} satisfies ApiResponse);
  } catch (e) {
    console.log(e);
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
