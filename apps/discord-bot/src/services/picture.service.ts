import { QueryResultRow } from 'pg';
import { db } from '../db/database';
import { DiscordPictureDto } from '../models/dto';
import { convertLocationPrefix, generatePfpUrl, generatePictureUrl } from '@simpictures/shared';

const PFP_BASE = 'https://d857qi8ux23to.cloudfront.net';
const DEFAULT_PFP = `${PFP_BASE}/default.jpg`;
const SITE_BASE = 'https://simpictures.com';

interface PictureRow extends QueryResultRow {
  id: number;
  image: string;
  description: string;
  accent_color: string;
  created_at: Date;
  preview_uuid: string;
  is_published: boolean;
  discord_queue_message_id: string | null;
  storage_version: 1 | 2;
  location_prefix: string;
  location_string: string | null;
  airport_code: string | null;
  username: string;
  pfp: string | null;
  moderator_username: string | null;
  moderation_message: string | null;
}

export async function getPictureDetails(
  id: number,
): Promise<DiscordPictureDto | null> {
  const row = await db.queryOne<PictureRow>(
    `SELECT
      p.id,
      p.image,
      p.description,
      p.accent_color,
      p.created_at,
      p.preview_uuid,
      p.is_published,
      p.discord_queue_message_id,
      p.location_prefix,
      p.location_string,
      a.gps_code AS airport_code,
      u.username,
      u.pfp,
      u.pfp_storage_version,
      m.username AS moderator_username,
      p.moderation_message,
      p.storage_version
    FROM pictures p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN airports a ON a.id = p.location_airport_id
    LEFT JOIN users m ON m.id = p.moderation_responsible
    WHERE p.id = $1`,
    [id],
  );

  if (!row?.image) return null;

  const locationPart = row.airport_code ?? row.location_string ?? '';
  const prefix = convertLocationPrefix(row.location_prefix);
  const title = [prefix, locationPart].filter(Boolean).join(' ');

  return {
    pictureId: row.id,
    pictureUrl: `${SITE_BASE}/picture/${row.id}`,
    authorUrl: `${SITE_BASE}/member/${row.username}`,
    authorUsername: row.username,
    authorPfp: generatePfpUrl(row.pfp, Number(row.pfp_storage_version) as 1 | 2, 'small'),
    title,
    description: row.description,
    image: generatePictureUrl(Number(row.storage_version) as 1 | 2, row.image, 'full'),
    accentColor: row.accent_color,
    submittedAt: row.created_at,
    previewUrl: `${SITE_BASE}/picture/preview/${row.preview_uuid}`,
    moderatorUsername: row.moderator_username,
    moderationMessage: row.moderation_message,
    isPublished: row.is_published,
    discordMessageId: row.discord_queue_message_id,
  };
}

export async function updateDiscordQueueMessageId(
  pictureId: number,
  messageId: string | null,
): Promise<void> {
  await db.query(
    `UPDATE pictures SET discord_queue_message_id = $1 WHERE id = $2`,
    [messageId, pictureId],
  );
}
