import { sessionUserIsActive } from '@/lib/services/auth/authPredicates';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { addEvent } from '@/lib/services/securityEvents';
import { headers } from 'next/headers';
import { requestInfo } from '@/lib/services/requestInfo';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json(
        { error: 'Error checking newsletter subscription' },
        { status: 401 },
      );
    if (!sessionUserIsActive(user))
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    const response = await fetch(
      `https://api.brevo.com/v3/contacts/${user.email}`,
      {
        headers: {
          'api-key': process.env.SECRET_BREVO_API_KEY ?? '',
        },
      },
    );
    if (response.status === 404) {
      return NextResponse.json({ error: 'No contact found' }, { status: 404 });
    }
    if (!response.ok) throw new Error(`Brevo API error: ${response.status}`);
    const brevoData = await response.json();
    return NextResponse.json({ blacklisted: brevoData.emailBlacklisted });
  } catch (error) {
    console.error('Error fetching newsletter subscription:', error);
    return NextResponse.json(
      { error: 'Error fetching newsletter subscription' },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json({ error: 'Forbidden.' }, { status: 401 });
    if (!sessionUserIsActive(user))
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    await fetch(`https://api.brevo.com/v3/contacts/${user.email}`, {
      method: 'DELETE',
      headers: { 'api-key': process.env.SECRET_BREVO_API_KEY ?? '' },
    });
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
    return new NextResponse(null, {
      status: 204,
    });
  } catch (error) {
    console.error('Error unsubscribing from the newsletter:', error);
    return NextResponse.json(
      { error: 'Error unsubscribing from the newsletter' },
      { status: 500 },
    );
  }
}

export async function POST() {
  try {
    const user = await getSessionUser();
    if (!user)
      return NextResponse.json(
        { error: 'Error checking newsletter subscription' },
        { status: 401 },
      );
    if (!sessionUserIsActive(user))
      return NextResponse.json({ error: 'Forbidden.' }, { status: 401 });
    await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': process.env.SECRET_BREVO_API_KEY ?? '',
      },
      body: JSON.stringify({ email: user.email, listIds: [2] }),
    });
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
    return new NextResponse(null, {
      status: 204,
    });
  } catch (error) {
    console.error('Error unsubscribing from the newsletter:', error);
    return NextResponse.json(
      { error: 'Error unsubscribing from the newsletter' },
      { status: 500 },
    );
  }
}
