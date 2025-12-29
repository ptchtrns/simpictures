"use server";

import pgConnect from "@/lib/db/pgConnect";

export async function findUsers(q: string) {
  const client = await pgConnect();
  if (!q) return "[]";
  const res = await client.query(
    `
    SELECT username, pfp, pfp_preview_hash, quick_bio, created_at
    FROM users
    WHERE username ILIKE '%' || $1 || '%' AND status <> 'banned'
    ORDER BY username
    `,
    [q],
  );
  return JSON.stringify(res.rows);
}
