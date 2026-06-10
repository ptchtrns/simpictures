import { NextResponse } from 'next/server';
import { ApiResponse } from '@/app/types/response';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/utils/requestInfo';
import { addEvent } from '@/services/securityEvents.service';
import {
  getNewsletterStatus,
  subscribeNewsletter,
  unsubscribeNewsletter,
} from '@/services/settings/newsletter.service';

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Forbidden.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error, data] = await getNewsletterStatus(user);

    if (error) {
      switch (error.reason) {
        case 'Config':
          return NextResponse.json(
            { message: 'Service misconfigured.' } satisfies ApiResponse,
            { status: 503 },
          );
        case 'ContactNotFound':
          return NextResponse.json(
            { message: 'No contact found' } satisfies ApiResponse,
            { status: 404 },
          );
        case 'BrevoError':
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    return NextResponse.json({ data } satisfies ApiResponse);
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function POST() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Forbidden.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error] = await subscribeNewsletter(user);

    if (error) {
      switch (error.reason) {
        case 'Config':
          return NextResponse.json(
            { message: 'Service misconfigured.' } satisfies ApiResponse,
            { status: 503 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    const { ip, location } = requestInfo(await headers());
    await addEvent({
      type: 'newsletter_preference_update',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: 'subscribed',
    });

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { message: 'Unauthorized.' } satisfies ApiResponse,
        { status: 401 },
      );
    }

    if (!sessionUserIsActive(user)) {
      return NextResponse.json(
        { message: 'Forbidden.' } satisfies ApiResponse,
        { status: 403 },
      );
    }

    const [error] = await unsubscribeNewsletter(user);

    if (error) {
      switch (error.reason) {
        case 'Config':
          return NextResponse.json(
            { message: 'Service misconfigured.' } satisfies ApiResponse,
            { status: 503 },
          );
        default:
          return NextResponse.json(
            { message: 'Unexpected error' } satisfies ApiResponse,
            { status: 500 },
          );
      }
    }

    const { ip, location } = requestInfo(await headers());
    await addEvent({
      type: 'newsletter_preference_update',
      successful: true,
      ip,
      location,
      userId: user.id,
      identifier: user.username,
      resultCode: 'unsubscribed',
    });

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { message: 'Unexpected error' } satisfies ApiResponse,
      { status: 500 },
    );
  }
}
