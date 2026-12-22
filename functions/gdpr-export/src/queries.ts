import {
  and,
  asc,
  eq,
  getColumns,
  inArray,
  isNull,
  ne,
  or,
  sql,
} from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import {
  auditLog,
  blogPosts,
  commentLikes,
  comments,
  createDb,
  highlightVotes,
  notifications,
  pictureLikes,
  pictures,
  reports,
  securityEvents,
  sessions,
  userConnections,
  userPasskeys,
  userRoles,
  users,
} from '@simpictures/db';
import type { AuditMetadata } from '@simpictures/shared';

export type Db = ReturnType<typeof createDb>;

/*
 * Every exported table declares a verdict for every column: true = included
 * in the export, false = excluded. `satisfies` makes this exhaustive — adding
 * a column to the schema breaks this build until the column is classified
 * here, so nothing can leak into or silently vanish from exports.
 *
 * Exclusion rationale (GDPR Art. 15 does not cover these, or Art. 15(4)
 * protects the rights of others): credentials and secrets (password hashes,
 * verification/reset keys, session tokens), internal staff-authored notes,
 * identities of other users, and derived internals users never see.
 */
type ColumnPlan<T extends { $inferSelect: unknown }> = Record<
  keyof T['$inferSelect'],
  boolean
>;

const userColumns = {
  id: true,
  createdAt: true,
  username: true,
  password: false,
  email: true,
  pfp: true,
  banner: true,
  quickBio: true,
  bio: true,
  newsletter: true,
  homeAirportId: true,
  emailVerifyKey: false,
  passwordChangeKey: false,
  passwordChangeAt: false,
  bannerPreviewHash: false,
  pfpPreviewHash: false,
  submissionsLimit: true,
  lastModified: true,
  agree: true,
  notificationOptions: true,
  // hashes of two-factor recovery codes, credentials
  recoveryCodes: false,
  rekognitionIgnore: false,
  sharing: true,
  changelogViewed: true,
  pfpStorageVersion: false,
  bannerStorageVersion: false,
  pfpStatus: false,
  bannerStatus: false,
  pfpPending: false,
  bannerPending: false,
  acceptedPhotosCount: true,
  rejectedPhotosCount: true,
} satisfies ColumnPlan<typeof users>;

const pictureColumns = {
  id: true,
  createdAt: true,
  queuedAt: true,
  acceptedAt: true,
  userId: false,
  aspectRatio: true,
  previewHash: false,
  flightsimId: true,
  category: true,
  subcategory: true,
  callsign: true,
  locationAirportId: true,
  locationString: true,
  airlineId: true,
  airlineString: true,
  aircraftAddonId: true,
  aircraftString: true,
  aircraftRegistration: true,
  departureAirportId: true,
  arrivalAirportId: true,
  flightTime: true,
  flightDistance: true,
  flightNumber: true,
  image: true,
  locationAirportIcao: true,
  departureAirportIcao: true,
  arrivalAirportIcao: true,
  status: true,
  screeningMessage: true,
  description: true,
  lastModified: true,
  inappropriateDetected: false,
  previewUuid: false,
  screeningResponsible: false,
  claimedAt: false,
  accentColor: false,
  discordQueueMessageId: false,
  storageVersion: false,
  watermark: true,
  discordQueueThreadUrl: false,
  discordHighlightThreadUrl: false,
  discordHighlightMessageId: false,
  license: true,
  highlightStatus: true,
  likeCount: true,
  // derived tonal data computed by the image-process lambda, adds nothing
  // beyond the exported picture image
  histogram: false,
} satisfies ColumnPlan<typeof pictures>;

const commentColumns = {
  id: true,
  createdAt: true,
  userId: false,
  pictureId: true,
  isReply: true,
  content: true,
  updatedAt: true,
  isDeleted: true,
  replyTo: true,
  originalReplyTo: true,
} satisfies ColumnPlan<typeof comments>;

const pictureLikeColumns = {
  id: true,
  createdAt: true,
  userId: false,
  pictureId: true,
} satisfies ColumnPlan<typeof pictureLikes>;

const commentLikeColumns = {
  id: true,
  createdAt: true,
  userId: false,
  commentId: true,
} satisfies ColumnPlan<typeof commentLikes>;

const notificationColumns = {
  id: true,
  createdAt: true,
  userId: false,
  link: true,
  content: true,
  codename: true,
  image: true,
  seen: true,
  instance: true,
} satisfies ColumnPlan<typeof notifications>;

const sessionColumns = {
  id: true,
  userId: false,
  uuid: false,
  ip: true,
  platform: true,
  until: true,
  location: true,
  publicUuid: false,
  lastActive: true,
} satisfies ColumnPlan<typeof sessions>;

const securityEventColumns = {
  id: true,
  createdAt: true,
  userId: false,
  ip: true,
  location: true,
  type: true,
  platform: true,
  identifierHash: true,
  successful: true,
  resultCode: true,
  supportUuid: true,
} satisfies ColumnPlan<typeof securityEvents>;

const userConnectionColumns = {
  id: true,
  createdAt: true,
  userId: false,
  providerUserId: true,
  username: true,
  provider: true,
  // the subject's own Patreon member id
  providerMemberId: true,
} satisfies ColumnPlan<typeof userConnections>;

/* Public key and credential ID identify the authenticator, credentials. */
const userPasskeyColumns = {
  id: true,
  createdAt: true,
  userId: false,
  name: true,
  credentialId: false,
  publicKey: false,
  counter: false,
  transports: true,
  lastUsedAt: true,
} satisfies ColumnPlan<typeof userPasskeys>;

/* granted_by names the staff member who granted the role — Art. 15(4). */
const userRoleColumns = {
  id: true,
  userId: false,
  role: true,
  grantedAt: true,
  grantedBy: false,
  // internal admin-only badge override, never surfaced to the user
  badgeHidden: false,
} satisfies ColumnPlan<typeof userRoles>;

const blogPostColumns = {
  id: true,
  createdAt: true,
  userId: false,
  uuid: true,
  slug: true,
  title: true,
  summary: true,
  content: true,
  imageUrl: true,
  visibility: true,
  keywords: true,
} satisfies ColumnPlan<typeof blogPosts>;

const highlightVoteColumns = {
  id: true,
  createdAt: true,
  pictureId: true,
  userId: false,
  vote: true,
  message: true,
} satisfies ColumnPlan<typeof highlightVotes>;

/*
 * Reports the subject filed. resolved_by names the admin who handled it,
 * Art. 15(4). The resolution note is kept, it was sent to the subject.
 */
const reportColumns = {
  id: true,
  createdAt: true,
  reporterId: false,
  kind: true,
  targetType: true,
  pictureId: true,
  commentId: true,
  userId: true,
  addonId: true,
  airlineId: true,
  developerId: true,
  message: true,
  status: true,
  resolvedBy: false,
  resolvedAt: true,
  resolutionNote: true,
} satisfies ColumnPlan<typeof reports>;

/*
 * The audit log is exported twice: the actions the subject took (actor_id is
 * them) and the actions taken on them by someone else. actor_id is dropped
 * from both — in the first it is the subject themselves, in the second it
 * identifies the moderator who acted, which Art. 15(4) keeps out.
 */
const auditLogColumns = {
  id: true,
  actorId: false,
  action: true,
  targetType: true,
  targetId: true,
  // exported key by key, see auditMetadataColumns
  metadata: false,
  createdAt: true,
} satisfies ColumnPlan<typeof auditLog>;

/*
 * metadata is free-form jsonb, so it gets its own verdict per key. Anything
 * naming or numbering another account, and anything that is purely an
 * internal moderation handle, stays out.
 */
const auditMetadataColumns = {
  authorId: false,
  authorUsername: false,
  previewUuid: false,
  pictureId: true,
  rejectionReasons: true,
  // markers found in the subject's own upload
  aiSignals: true,
  failureReason: true,
  imageType: true,
  imageKey: true,
  pendingKey: true,
  vote: true,
  decision: true,
  // always the subject's own username, already in user.json
  username: false,
  // the subject's own roles, mirroring the exported user_roles rows
  rolesAdded: true,
  rolesRemoved: true,
  // internal admin-only badge override, mirrors userRoles.badgeHidden
  badgeHiddenAdded: false,
  badgeHiddenRemoved: false,
  // the subject's own former identifiers, which user.json no longer carries
  previousUsername: true,
  previousEmail: true,
  newEmail: true,
  // counts the subject's own sessions
  sessionsRevoked: true,
  // counts the subject's own passkeys
  passkeysRemoved: true,
  // internal moderation handle
  blocklistTypes: false,
  // internal moderation flag, never surfaced to the author
  ignoreRejectReasons: false,
  // internal moderation flag
  forced: false,
  revokedAcceptance: false,
  // public catalog entry the subject added
  catalogName: true,
  // the subject's own reports, mirroring the exported reports rows
  reportKind: true,
  reportTargetType: true,
} satisfies Record<keyof AuditMetadata, boolean>;

const exportedMetadataKeys = Object.entries(auditMetadataColumns)
  .filter(([, exported]) => exported)
  .map(([key]) => key);

function pickMetadata(metadata: unknown): Record<string, unknown> | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const source = metadata as Record<string, unknown>;
  const picked = Object.fromEntries(
    exportedMetadataKeys
      .filter((key) => source[key] !== undefined)
      .map((key) => [key, source[key]]),
  );
  return Object.keys(picked).length > 0 ? picked : null;
}

interface DatasetSpec {
  name: string;
  table: PgTable;
  userColumn: PgColumn;
  plan: Record<string, boolean>;
}

const datasets: DatasetSpec[] = [
  { name: 'user', table: users, userColumn: users.id, plan: userColumns },
  {
    name: 'pictures',
    table: pictures,
    userColumn: pictures.userId,
    plan: pictureColumns,
  },
  {
    name: 'comments',
    table: comments,
    userColumn: comments.userId,
    plan: commentColumns,
  },
  {
    name: 'pictureLikes',
    table: pictureLikes,
    userColumn: pictureLikes.userId,
    plan: pictureLikeColumns,
  },
  {
    name: 'commentLikes',
    table: commentLikes,
    userColumn: commentLikes.userId,
    plan: commentLikeColumns,
  },
  {
    name: 'notifications',
    table: notifications,
    userColumn: notifications.userId,
    plan: notificationColumns,
  },
  {
    name: 'sessions',
    table: sessions,
    userColumn: sessions.userId,
    plan: sessionColumns,
  },
  {
    name: 'securityEvents',
    table: securityEvents,
    userColumn: securityEvents.userId,
    plan: securityEventColumns,
  },
  {
    name: 'userConnections',
    table: userConnections,
    userColumn: userConnections.userId,
    plan: userConnectionColumns,
  },
  {
    name: 'userPasskeys',
    table: userPasskeys,
    userColumn: userPasskeys.userId,
    plan: userPasskeyColumns,
  },
  {
    name: 'userRoles',
    table: userRoles,
    userColumn: userRoles.userId,
    plan: userRoleColumns,
  },
  {
    name: 'blogPosts',
    table: blogPosts,
    userColumn: blogPosts.userId,
    plan: blogPostColumns,
  },
  {
    name: 'highlightVotes',
    table: highlightVotes,
    userColumn: highlightVotes.userId,
    plan: highlightVoteColumns,
  },
  {
    name: 'reports',
    table: reports,
    userColumn: reports.reporterId,
    plan: reportColumns,
  },
];

function pickColumns(
  table: PgTable,
  plan: Record<string, boolean>,
): Record<string, PgColumn> {
  return Object.fromEntries(
    Object.entries(getColumns(table)).filter(([name]) => plan[name]),
  );
}

async function selectAuditRows(db: Db, where: SQL) {
  const rows = await db
    .select({
      ...pickColumns(auditLog, auditLogColumns),
      metadata: auditLog.metadata,
    })
    .from(auditLog)
    .where(where)
    .orderBy(asc(auditLog.id));

  return rows.map((row) => ({
    ...row,
    metadata: pickMetadata(row.metadata),
  }));
}

/**
 * Audit entries the subject did not write themselves but that are about them:
 * decisions on their pictures and comments, and actions on their account.
 * target_id is text, hence the cast on the id subqueries.
 */
function auditLogAboutSubject(db: Db, userId: number): SQL {
  const ownPictureIds = db
    .select({ id: sql<string>`${pictures.id}::text` })
    .from(pictures)
    .where(eq(pictures.userId, userId));
  const ownCommentIds = db
    .select({ id: sql<string>`${comments.id}::text` })
    .from(comments)
    .where(eq(comments.userId, userId));

  return and(
    or(isNull(auditLog.actorId), ne(auditLog.actorId, userId)),
    or(
      and(
        eq(auditLog.targetType, 'user'),
        eq(auditLog.targetId, String(userId)),
      ),
      and(
        eq(auditLog.targetType, 'picture'),
        inArray(auditLog.targetId, ownPictureIds),
      ),
      and(
        eq(auditLog.targetType, 'comment'),
        inArray(auditLog.targetId, ownCommentIds),
      ),
    ),
  )!;
}

export interface PictureImage {
  key: string;
  storageVersion: number;
}

export interface ExportedData {
  datasets: Record<string, unknown[]>;
  pictureImages: PictureImage[];
  pfp: string | null;
  pfpStorageVersion: number;
  banner: string | null;
  bannerStorageVersion: number;
}

export async function queryUserData(
  db: Db,
  userId: number,
): Promise<ExportedData> {
  const result: Record<string, unknown[]> = {};
  for (const dataset of datasets) {
    const orderColumn = getColumns(dataset.table).id as PgColumn;
    result[dataset.name] = await db
      .select(pickColumns(dataset.table, dataset.plan))
      .from(dataset.table)
      .where(eq(dataset.userColumn, userId))
      .orderBy(asc(orderColumn));
  }

  if (result.user.length === 0) {
    throw new Error(`User ${userId} not found`);
  }

  result.auditLog = await selectAuditRows(db, eq(auditLog.actorId, userId));
  result.auditLogAboutYou = await selectAuditRows(
    db,
    auditLogAboutSubject(db, userId),
  );

  const user = result.user[0] as { pfp: string | null; banner: string };

  // storageVersion columns are excluded from the exported JSON (not
  // user-facing data), so fetch them separately for routing image lookups
  // to the correct bucket/key layout.
  const pictureStorage = await db
    .select({ image: pictures.image, storageVersion: pictures.storageVersion })
    .from(pictures)
    .where(eq(pictures.userId, userId))
    .orderBy(asc(pictures.id));

  const [userStorage] = await db
    .select({
      pfpStorageVersion: users.pfpStorageVersion,
      bannerStorageVersion: users.bannerStorageVersion,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return {
    datasets: result,
    pictureImages: pictureStorage.map((p) => ({
      key: p.image,
      storageVersion: p.storageVersion,
    })),
    pfp: user.pfp,
    pfpStorageVersion: userStorage.pfpStorageVersion,
    // banner column holds either a hex color or an image key
    banner: user.banner.startsWith('#') ? null : user.banner,
    bannerStorageVersion: userStorage.bannerStorageVersion,
  };
}
