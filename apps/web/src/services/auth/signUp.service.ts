import 'server-only';

import pool from '@/lib/db/pool';
import { ok, err } from '@/lib/utils/result';

export async function checkSignUpEligibility(username: string, email: string) {
  const usernameBan = (
    await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM blocklist WHERE type = 'username' AND LOWER(value) = LOWER($1)
      ) AS exists`,
      [username],
    )
  ).rows[0]['exists'];

  if (usernameBan) return err({ reason: 'UsernameBanned' as const });

  const emailBan = (
    await pool.query(
      `SELECT EXISTS (
        SELECT 1 FROM blocklist WHERE type = 'email' AND LOWER(value) = LOWER($1)
      ) AS exists`,
      [email],
    )
  ).rows[0]['exists'];

  if (emailBan) return err({ reason: 'EmailBanned' as const });

  const usernameExists = (
    await pool.query(
      `SELECT EXISTS (SELECT 1 FROM users WHERE username = $1) AS exists`,
      [username],
    )
  ).rows[0]['exists'];

  if (usernameExists) return err({ reason: 'UsernameUnavailable' as const });

  const emailExists = (
    await pool.query(
      `SELECT EXISTS (SELECT 1 FROM users WHERE email = $1) AS exists`,
      [email],
    )
  ).rows[0]['exists'];

  if (emailExists) return err({ reason: 'EmailUnavailable' as const });

  return ok(undefined);
}

export async function createUser(
  username: string,
  email: string,
  emailKey: string,
  newsletter: boolean,
  agree: boolean,
) {
  const newUser = (
    await pool.query(
      `INSERT INTO users (
        username, email, password, email_verify_key, password_change_key,
        password_change_at, quick_bio, bio, newsletter, home_airport_id,
        pfp, pfp_preview_hash, banner, banner_preview_hash, status, agree
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
      ) RETURNING id`,
      [
        username,
        email,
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

  return ok({ id: newUser.id as number });
}
