import { asc, eq, getTableColumns } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import {
  blogPosts,
  commentLikes,
  comments,
  createDb,
  highlightVotes,
  highlightWeekAssignments,
  loginAttempts,
  notifications,
  pictureLikes,
  pictures,
  securityEvents,
  sessions,
  uploadLog,
  userConnections,
  users,
} from '@simpictures/db';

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
  status: true,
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
  rekognitionIgnore: false,
  sharing: true,
  changelogViewed: true,
  pfpStorageVersion: false,
  bannerStorageVersion: false,
} satisfies ColumnPlan<typeof users>;

const pictureColumns = {
  id: true,
  createdAt: true,
  userId: false,
  aspectRatio: true,
  previewHash: false,
  usageOutside: true,
  isPublished: true,
  flightsimId: true,
  category: true,
  subcategory: true,
  callsign: true,
  locationAirportId: true,
  locationString: true,
  locationPrefix: true,
  airlineId: true,
  airlineString: true,
  aircraftId: true,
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
  screeningStatus: true,
  screeningMessage: true,
  description: true,
  lastModified: true,
  inappropriateDetected: false,
  previewUuid: false,
  screeningResponsible: false,
  allowAppeals: true,
  notes: false,
  accentColor: false,
  discordQueueMessageId: false,
  storageVersion: false,
  watermark: true,
  discordQueueThreadUrl: false,
  discordHighlightThreadUrl: false,
  discordHighlightMessageId: false,
  license: true,
  highlightStatus: true,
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

const loginAttemptColumns = {
  id: true,
  createdAt: true,
  ip: true,
  location: true,
  platform: true,
  userId: false,
  successful: true,
} satisfies ColumnPlan<typeof loginAttempts>;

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
} satisfies ColumnPlan<typeof userConnections>;

const uploadLogColumns = {
  id: true,
  createdAt: true,
  userId: false,
} satisfies ColumnPlan<typeof uploadLog>;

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

const highlightWeekAssignmentColumns = {
  id: true,
  createdAt: true,
  year: true,
  weekNumber: true,
  userId: false,
} satisfies ColumnPlan<typeof highlightWeekAssignments>;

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
    name: 'loginAttempts',
    table: loginAttempts,
    userColumn: loginAttempts.userId,
    plan: loginAttemptColumns,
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
    name: 'uploadLog',
    table: uploadLog,
    userColumn: uploadLog.userId,
    plan: uploadLogColumns,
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
    name: 'highlightWeekAssignments',
    table: highlightWeekAssignments,
    userColumn: highlightWeekAssignments.userId,
    plan: highlightWeekAssignmentColumns,
  },
];

function pickColumns(
  table: PgTable,
  plan: Record<string, boolean>,
): Record<string, PgColumn> {
  return Object.fromEntries(
    Object.entries(getTableColumns(table)).filter(([name]) => plan[name]),
  );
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
    const orderColumn = getTableColumns(dataset.table).id as PgColumn;
    result[dataset.name] = await db
      .select(pickColumns(dataset.table, dataset.plan))
      .from(dataset.table)
      .where(eq(dataset.userColumn, userId))
      .orderBy(asc(orderColumn));
  }

  if (result.user.length === 0) {
    throw new Error(`User ${userId} not found`);
  }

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
