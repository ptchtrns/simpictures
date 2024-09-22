"use server"

import dbConnect from "@/lib/dbConnect";
import { checkAuth } from "../auth/checkAuth";
import pgConnect from "@/lib/pgConnect";

type PicturesFilter = {
  id?: number;
  user_id?: number;
}

/**
 * 
 * @param skip how many pictures to not fetch
 * @param limit how many picture to load after skip number
 * @param filter filter object
 * @param isPublished which pictures to load
 * @param inverted invert order or not
 * @returns 
 */
export default async function fetchPictures(skip: number, limit: number, filter: PicturesFilter, isPublished: "published" | "unpublished" | "unpublishedWithoutRejected" | "all" = "published", inverted?: boolean){
  await dbConnect()
  const client = await pgConnect()
  const user = await checkAuth()

  const conditions = [];
  const values = [];

  if (filter.user_id) {
    conditions.push(`user_id = $${values.length + 1}`);
    values.push(filter.user_id);
  }
  if (filter.id) {
    conditions.push(`id = $${values.length + 1}`);
    values.push(filter.id);
  }

  switch (isPublished) {
    case "published":
      conditions.push(`is_published = true`);
      break;
    case "unpublished":
      if (user && (filter.user_id === user.id || user.status === "moderator")) {
        conditions.push(`is_published = false`);
      }
      break;
    case "unpublishedWithoutRejected":
      if (user && (filter.user_id === user.id || user.status === "moderator")) {
        conditions.push(`is_published = false`);
        conditions.push(`moderation_status IS NULL`);
      }
      break;
    case "all":
      if (user && (filter.user_id === user.id || user.status === "moderator")) {
        // No additional conditions needed for 'all' with user privileges
      } else { // if not authorized, display only published
        conditions.push(`is_published = true`);
      }
      break;
  }

  let query = `SELECT id, is_published, image, aspect_ratio, preview_hash FROM pictures`;
  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }
  query += ` ORDER BY created_at ${inverted ? 'ASC' : 'DESC'}`;
  query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;

  // Add limit and offset values to the parameter array
  values.push(limit);
  values.push(skip);

  const { rows } = await client.query(query, values);
  return JSON.stringify(rows);
}