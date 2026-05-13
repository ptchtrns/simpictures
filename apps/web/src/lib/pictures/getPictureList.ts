import pool from '@/lib/db/pool';
import { getSessionUser } from '../services/auth/getSessionUser';

// Allowed sort parameters and their corresponding DB columns
export const allowedSorts = {
  created_at: 'picture.created_at',
} as const;
export type SortBy = keyof typeof allowedSorts; // "created_at" | "id"

export type PictureStatus =
  | 'published'
  | 'highlighted'
  | 'all'
  | 'queued'
  | 'rejected';

export type PicturesFilter = {
  user_id?: number;
  status?: PictureStatus;
};

const getPictureList = async (
  filter: PicturesFilter,
  cursor: number | null,
  inverted: boolean,
  sortBy: SortBy,
) => {
  const user = await getSessionUser();

  const sortColumn = allowedSorts[sortBy]; // "picture.created_at" or "picture.id"

  const conditions: string[] = [];
  const values: (string | number)[] = [];

  if (cursor !== null) {
    const operator = inverted ? '>' : '<'; // ASC = inverted = next, DESC = normal
    conditions.push(`picture.id ${operator} $${values.length + 1}`);
    values.push(cursor);
  }
  if (filter.user_id) {
    conditions.push(`picture.user_id = $${values.length + 1}`);
    values.push(filter.user_id);
  }

  switch (filter.status) {
    case 'queued':
      if (user && (filter.user_id == user.id || user.status == 'moderator')) {
        conditions.push('picture.is_published = false');
        conditions.push("picture.moderation_status = 'queued'");
        break;
      }
    case 'rejected':
      if (user && (filter.user_id == user.id || user.status == 'moderator')) {
        conditions.push('picture.is_published = false');
        conditions.push("picture.moderation_status = 'rejected'");
        break;
      }
    case 'all':
      if (user && (filter.user_id == user.id || user.status == 'moderator')) {
        // No additional conditions needed for 'all' with user privileges
      } else {
        conditions.push('picture.is_published = true');
      }
      break;
    default:
    case 'published':
    case 'highlighted':
      conditions.push('picture.is_published = true');
      break;
  }

  let query = `SELECT
        picture.id,
        picture.user_id,
        picture.is_published,
        picture.image,
        picture.aspect_ratio,
        picture.preview_hash,
        u.username,
        u.pfp_preview_hash,
        u.pfp,
        picture.created_at,
        picture.aircraft_registration,
        aircraft.code AS aircraft_code,
        picture.location_prefix,
        location.gps_code AS location_airport_icao,
        picture.location_string,
        picture.preview_uuid,
        EXISTS (
          SELECT 1
          FROM highlighted_pictures
          WHERE highlighted_pictures.picture_id = picture.id
        ) AS is_highlighted,
        picture.storage_version,
        picture.moderation_status
      ${
        filter.status === 'highlighted'
          ? `
          FROM highlighted_pictures AS hp
          JOIN pictures AS picture ON hp.picture_id = picture.id
        `
          : `
          FROM pictures AS picture
        `
      }
      LEFT JOIN users AS u ON picture.user_id = u.id
      LEFT JOIN aircraft ON picture.aircraft_id = aircraft.id
      LEFT JOIN airports AS location ON picture.location_airport_id = location.id`;
  if (conditions.length > 0) {
    query += ` WHERE ${conditions.join(' AND ')}`;
  }

  query += ` ORDER BY ${sortColumn} ${inverted ? 'ASC' : 'DESC'}, picture.id ${inverted ? 'ASC' : 'DESC'} LIMIT 19`;

  const { rows } = await pool.query(query, values);
  const hasMore = rows.length > 18;
  if (hasMore) {
    rows.pop(); // remove the extra row
  }
  const lastRow = rows[rows.length - 1];
  const nextCursor = lastRow ? (lastRow.id as number) : undefined;

  return { rows, hasMore, nextCursor };
};

export default getPictureList;
