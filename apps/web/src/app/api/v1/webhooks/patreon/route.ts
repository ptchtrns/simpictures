import { createHmac } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getIntegration } from '@/lib/config';
import { safeCompare } from '@/lib/utils/safeCompare';
import { syncPatreonRoles } from '@/services/patreon/patreonRoleSync.service';

type PatreonMemberWebhookPayload = {
  data: {
    id: string;
    relationships: {
      user: { data: { id: string } };
      currently_entitled_tiers: { data: { id: string }[] };
    };
  };
};

/*
 * Patreon signs the raw request body with HMAC-MD5, not SHA-256 — its
 * signature scheme predates the rest of this codebase's webhook-free
 * conventions, so this is intentionally the one place MD5 is used.
 */
export async function POST(req: NextRequest) {
  const [configError, patreon] = getIntegration('patreon');
  if (configError) return NextResponse.json({}, { status: 500 });

  const signature = req.headers.get('x-patreon-signature');
  const event = req.headers.get('x-patreon-event');
  if (!signature || !event) return NextResponse.json({}, { status: 400 });

  // Must read the raw body before any JSON parsing — the signature covers
  // the exact bytes Patreon sent, not a reserialized version of them.
  const rawBody = await req.text();
  const expectedSignature = createHmac('md5', patreon.PATREON_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (!safeCompare(signature, expectedSignature))
    return NextResponse.json({}, { status: 401 });

  let payload: PatreonMemberWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({}, { status: 400 });
  }

  const patreonUserId = payload.data?.relationships?.user?.data?.id;
  if (!patreonUserId) return NextResponse.json({}, { status: 400 });

  const tierIds = event.endsWith(':delete')
    ? []
    : (payload.data.relationships.currently_entitled_tiers?.data.map(
        (tier) => tier.id,
      ) ?? []);

  await syncPatreonRoles(patreonUserId, tierIds);

  return NextResponse.json({}, { status: 200 });
}
