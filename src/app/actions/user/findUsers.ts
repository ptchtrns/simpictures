"use server"

import pgConnect from "@/lib/pgConnect"

export async function findUsers(q: string) {
  const client = await pgConnect()
  const res = await client.query(`
    SELECT username, pfp, pfp_preview_hash, quick_bio
    FROM users
    WHERE username ILIKE '%' || $1 || '%'
    ORDER BY username
    `, [q])
  return JSON.stringify(res.rows)
}