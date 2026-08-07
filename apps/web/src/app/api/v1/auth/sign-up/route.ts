import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { ApiResponse } from '@/types/response';
import { createNewSession } from '@/services/auth/createNewSession';
import { sendConfirmEmailLink } from '@/services/email.service';
import setPassword from '@/services/auth/setPassword';
import {
  checkSignUpEligibility,
  createUser,
} from '@/services/auth/signUp.service';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import auditLogger from '@/services/auditLogger.service';
import { requestInfo } from '@/lib/utils/requestInfo';
import { signUpSchema } from '@/schemas/auth.schema';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { get } from '@vercel/edge-config';
import { getConfig } from '@/lib/config';

const allowedFields = [
  'username',
  'email',
  'password',
  'agree',
  'newsletter',
] as const;

export async function POST(request: NextRequest) {
  const [configError] = getConfig();
  if (configError) {
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }

  try {
    const sign_up_temporarily_disabled = (await get(
      'sign_up_temporarily_disabled',
    )) as boolean;
    if (sign_up_temporarily_disabled) {
      return NextResponse.json(
        { message: 'Please try again later.' } satisfies ApiResponse,
        { status: 400 },
      );
    }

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
      types: ['sign_up'],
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

    const validation = signUpSchema.safeParse({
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
        { status: 400 },
      );
    }

    const [eligibilityError] = await checkSignUpEligibility(
      username,
      lowerCaseEmail,
    );

    if (eligibilityError) {
      switch (eligibilityError.reason) {
        case 'UsernameBanned':
        case 'UsernameUnavailable':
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
        case 'EmailBanned':
        case 'EmailUnavailable':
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
        default:
          return NextResponse.json(
            { message: 'Unexpected error.' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    const emailKey = uuidv4();

    /* Insert first: the unique constraints settle races the eligibility check
     * above cannot, and no confirm email goes out for a losing insert. */
    const [createError, newUser] = await createUser(
      username,
      lowerCaseEmail,
      emailKey,
      newsletter,
      agree,
    );

    if (createError) {
      switch (createError.reason) {
        case 'UsernameUnavailable':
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
        case 'EmailUnavailable':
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
    }

    await sendConfirmEmailLink({
      emailKey,
      recipientEmail: lowerCaseEmail,
      recipientUsername: username,
    });

    await setPassword(newUser!.id, password);
    await createNewSession(newUser!.id, platform);

    await addEvent({
      type: 'sign_up',
      successful: true,
      ip,
      location,
      platform,
      identifier: username,
      resultCode: 'signed_up',
    });

    await auditLogger({
      action: 'user.sign_up',
      targetType: 'user',
      targetId: newUser!.id,
      actorId: newUser!.id,
      metadata: { username },
    });

    return NextResponse.json({} satisfies ApiResponse);
  } catch (e) {
    console.log(e);
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
