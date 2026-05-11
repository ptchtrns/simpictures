import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import { sendDiscordMessage } from '@/lib/services/discordSqs';

interface PageProps {
  searchParams: Promise<{ code?: string; error?: string }>;
}

const codeSchema = z.object({ code: z.string().min(1).max(512) });

export default async function DiscordConnectPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user) redirect('/auth/sign-in');

  const { code, error } = await searchParams;

  if (error) return <span>Discord authorization was denied or cancelled.</span>;

  const parsed = codeSchema.safeParse({ code });
  if (!parsed.success)
    return <span>Invalid or missing authorization code.</span>;

  let errorMessage: string | null = null;

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        grant_type: 'authorization_code',
        code: parsed.data.code,
        redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/connect/discord`,
      }),
    });

    if (!tokenRes.ok)
      throw new Error('Failed to exchange authorization code with Discord.');

    const { access_token } = await tokenRes.json();

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${access_token}` },
    });

    if (!userRes.ok) throw new Error('Failed to retrieve Discord user info.');

    const { id, username } = await userRes.json();

    await pool.query(
      `INSERT INTO user_connections (user_id, provider, provider_user_id, username)
       VALUES ($1, 'discord', $2, $3)
       ON CONFLICT (user_id, provider)
       DO UPDATE SET provider_user_id = EXCLUDED.provider_user_id, username = EXCLUDED.username`,
      [user.id, id, username],
    );

    await sendDiscordMessage({ type: 'discord_connect', discordUserId: id });
  } catch (err) {
    errorMessage =
      err instanceof Error
        ? err.message
        : 'An unexpected error occurred while connecting Discord.';
  }

  if (errorMessage) return <span>{errorMessage}</span>;

  redirect('/settings/account');
}
