import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { ApiResponse } from '@/types/response';
import { createNewSession } from '@/services/auth/createNewSession';
import {
  checkSignUpEligibility,
  createUser,
} from '@/services/auth/signUp.service';
import { confirmEmail } from '@/services/auth/emailConfirm.service';
import {
  endAuthChallenge,
  getAuthChallenge,
} from '@/services/auth/authChallenge.service';
import { getSessionUser } from '@/services/auth/getSessionUser';
import handleValidationError from '@/lib/utils/handleValidationError';
import auditLogger from '@/services/auditLogger.service';
import { requestInfo } from '@/lib/utils/requestInfo';
import { googleSignUpSchema } from '@/schemas/auth.schema';
import {
  addEvent,
  hasTooManyAttempts,
} from '@/services/securityEvents.service';
import { isKillSwitchOn } from '@/lib/killSwitches';
import { upsertUserConnection } from '@/db/queries/userConnections';
import { selectUserByConnection } from '@/db/queries/users';

const allowedFields = ['username', 'agree', 'newsletter'] as const;

export async function POST(request: NextRequest) {
  try {
    if (await isKillSwitchOn('sign_up_temporarily_disabled')) {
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

    const challenge = await getAuthChallenge('google_sign_up');
    if (!challenge) {
      return NextResponse.json(
        {
          message: 'Your Google sign-up has expired. Please start again.',
        } satisfies ApiResponse,
        { status: 401 },
      );
    }

    const { googleId, email, platform } = challenge.data;
    const body = await request.json();
    const { ip, location } = requestInfo(request.headers);

    const tooManyAttempts = await hasTooManyAttempts({
      ip,
      identifier: body?.username,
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
          identifier: body?.username,
          resultCode: 'rate_limited',
        },
        true,
      );
      return NextResponse.json(
        { message: `Too many attempts. ${supportUuid}` } satisfies ApiResponse,
        { status: 429 },
      );
    }

    const validation = googleSignUpSchema.safeParse(body);
    if (!validation.success) {
      const { root, fieldErrors } = handleValidationError(
        validation.error,
        allowedFields,
      );
      return NextResponse.json(
        { message: root, fieldErrors } satisfies ApiResponse,
        { status: 400 },
      );
    }

    const { username, agree, newsletter = false } = validation.data;

    const [eligibilityError] = await checkSignUpEligibility(username, email);
    if (eligibilityError) {
      const usernameError =
        eligibilityError.reason === 'UsernameBanned' ||
        eligibilityError.reason === 'UsernameUnavailable';
      await addEvent({
        type: 'sign_up',
        successful: false,
        ip,
        location,
        platform,
        identifier: username,
        resultCode: usernameError ? 'invalid_username' : 'invalid_email',
      });
      return usernameError
        ? NextResponse.json(
            {
              fieldErrors: { username: 'This username is unavailable' },
            } satisfies ApiResponse,
            { status: 400 },
          )
        : NextResponse.json(
            {
              message: 'An account with this e-mail already exists.',
            } satisfies ApiResponse,
            { status: 400 },
          );
    }

    if (await selectUserByConnection('google', googleId)) {
      return NextResponse.json(
        {
          message:
            'This Google account is already connected to a SimPictures account.',
        } satisfies ApiResponse,
        { status: 400 },
      );
    }

    /*
     * No password: the account signs in with Google until the user sets one
     * through a reset link. The e-mail unique constraint stops a concurrent
     * sign-up with the same Google account here.
     */
    const emailKey = uuidv4();
    const [createError, newUser] = await createUser(
      username,
      email,
      emailKey,
      newsletter,
      agree,
    );

    if (createError) {
      return createError.reason === 'UsernameUnavailable'
        ? NextResponse.json(
            {
              fieldErrors: { username: 'This username is unavailable' },
            } satisfies ApiResponse,
            { status: 400 },
          )
        : NextResponse.json(
            {
              message: 'An account with this e-mail already exists.',
            } satisfies ApiResponse,
            { status: 400 },
          );
    }

    await upsertUserConnection(newUser.id, 'google', googleId, email);
    // Google verified the e-mail, so it is confirmed without a link.
    await confirmEmail(email, emailKey);
    await endAuthChallenge('google_sign_up', challenge.id);
    await createNewSession(newUser.id, platform);

    await addEvent({
      type: 'sign_up',
      successful: true,
      userId: newUser.id,
      ip,
      location,
      platform,
      identifier: username,
      resultCode: 'signed_up',
    });

    await auditLogger({
      action: 'user.sign_up',
      targetType: 'user',
      targetId: newUser.id,
      actorId: newUser.id,
      metadata: { username },
    });

    return NextResponse.json({} satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error.' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
