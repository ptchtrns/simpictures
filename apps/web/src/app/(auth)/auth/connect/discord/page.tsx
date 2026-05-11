import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';

interface PageProps {
  searchParams: Promise<{
    code?: string;
    error?: string;
  }>;
}

export default async function DiscordConnectPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/auth/sign-in');
  }

  const { code, error } = await searchParams;

  if (error) {
    return <span>Discord authorization was denied or cancelled.</span>;
  }

  const params = z.object({ code: z.string().min(1).max(512) });
  const validated = params.safeParse({ code });
  console.log(error);
  if (!validated.success) {
    return <span>Invalid or missing authorization code.</span>;
  }

  // Exchange code for access token
  let discordUserId: string;
  let discordUsername: string;
  let errorMessage: string | null = null;

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
        client_secret: process.env.DISCORD_CLIENT_SECRET!,
        grant_type: 'authorization_code',
        code: validated.data.code,
        redirect_uri: `${process.env.NEXT_PUBLIC_BASE_URL}/auth/connect/discord`,
      }),
    });

    if (!tokenRes.ok) {
      errorMessage = 'Failed to exchange authorization code with Discord.';
    } else {
      const tokenData = await tokenRes.json();

      const userRes = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      if (!userRes.ok) {
        errorMessage = 'Failed to retrieve Discord user info.';
      } else {
        const discordUser = await userRes.json();
        discordUserId = discordUser.id;
        discordUsername = discordUser.username;
      }
    }
  } catch {
    errorMessage = 'An unexpected error occurred while connecting Discord.';
  }

  if (!errorMessage) {
    // Store the Discord connection
    try {
      await pool.query(
        `INSERT INTO user_connections (user_id, provider, provider_user_id, provider_username)
         VALUES ($1, 'discord', $2, $3)
         ON CONFLICT (user_id, provider) DO UPDATE
           SET provider_user_id = EXCLUDED.provider_user_id,
               provider_username = EXCLUDED.provider_username,
               updated_at = NOW()`,
        [user.id, discordUserId!, discordUsername!],
      );
    } catch {
      errorMessage = 'Failed to save Discord connection.';
    }
  }

  if (errorMessage) {
    return <span>{errorMessage}</span>;
  }

  redirect('/settings/account');
}
