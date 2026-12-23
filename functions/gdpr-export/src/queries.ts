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
import * as schema from '@simpictures/db';
import {
  addons,
  addonsPicturesRelations,
  auditLog,
  blogPostCategories,
  blogPostCategoriesRelations,
  blogPosts,
  comments,
  createDb,
  pictures,
  users,
} from '@simpictures/db';
import { auditMetadataPlan, exportPlan } from './exportPlan';
import type { CustomQueryTable } from './exportPlan';

export type Db = ReturnType<typeof createDb>;

function pickMetadata(
  metadata: unknown,
  aboutSubject: boolean,
): Record<string, unknown> | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const source = metadata as Record<string, unknown>;
  const picked = Object.fromEntries(
    Object.entries(auditMetadataPlan)
      .filter(
        ([key, verdict]) =>
          source[key] !== undefined &&
          (verdict === 'aboutSubject' ? aboutSubject : verdict),
      )
      .map(([key]) => [key, source[key]]),
  );
  return Object.keys(picked).length > 0 ? picked : null;
}

interface Dataset {
  name: string;
  table: PgTable;
  userColumn: PgColumn;
  plan: Record<string, boolean>;
}

const datasets: Dataset[] = Object.entries<
  | { file?: string; subject: string | null; columns: Record<string, boolean> }
  | false
>(exportPlan).flatMap(([name, entry]) => {
  if (!entry || !entry.subject) return [];
  const table = schema[name as keyof typeof exportPlan];
  const columns: Record<string, PgColumn> = getColumns(table as PgTable);
  return {
    name: entry.file ?? name,
    table,
    userColumn: columns[entry.subject],
    plan: entry.columns,
  };
});

function pickColumns(
  table: PgTable,
  plan: Record<string, boolean>,
): Record<string, PgColumn> {
  return Object.fromEntries(
    Object.entries(getColumns(table)).filter(([name]) => plan[name]),
  );
}

/* Neither relation has a user column, rows are found through their parent. */
function selectPictureAddons(db: Db, userId: number) {
  return db
    .select({
      ...pickColumns(
        addonsPicturesRelations,
        exportPlan.addonsPicturesRelations.columns,
      ),
      addonName: addons.name,
    })
    .from(addonsPicturesRelations)
    .innerJoin(pictures, eq(addonsPicturesRelations.pictureId, pictures.id))
    .leftJoin(addons, eq(addonsPicturesRelations.addonId, addons.id))
    .where(eq(pictures.userId, userId))
    .orderBy(asc(addonsPicturesRelations.id));
}

function selectBlogPostCategories(db: Db, userId: number) {
  return db
    .select({
      ...pickColumns(
        blogPostCategoriesRelations,
        exportPlan.blogPostCategoriesRelations.columns,
      ),
      categoryName: blogPostCategories.displayName,
    })
    .from(blogPostCategoriesRelations)
    .innerJoin(blogPosts, eq(blogPostCategoriesRelations.postId, blogPosts.id))
    .innerJoin(
      blogPostCategories,
      eq(blogPostCategoriesRelations.categoryId, blogPostCategories.id),
    )
    .where(eq(blogPosts.userId, userId))
    .orderBy(asc(blogPostCategoriesRelations.id));
}

async function selectAuditRows(
  db: Db,
  where: SQL,
  isAboutSubject: (row: {
    targetType: string | null;
    targetId: string | null;
  }) => boolean,
) {
  const rows = await db
    .select({
      entry: pickColumns(auditLog, exportPlan.auditLog.columns),
      metadata: auditLog.metadata,
      targetType: auditLog.targetType,
      targetId: auditLog.targetId,
    })
    .from(auditLog)
    .where(where)
    .orderBy(asc(auditLog.id));

  return rows.map(({ entry, metadata, ...target }) => ({
    ...entry,
    metadata: pickMetadata(metadata, isAboutSubject(target)),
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

const customQueries: Record<
  CustomQueryTable,
  (db: Db, userId: number) => Promise<Record<string, unknown[]>>
> = {
  addonsPicturesRelations: async (db, userId) => ({
    [exportPlan.addonsPicturesRelations.file]: await selectPictureAddons(
      db,
      userId,
    ),
  }),
  blogPostCategoriesRelations: async (db, userId) => ({
    [exportPlan.blogPostCategoriesRelations.file]:
      await selectBlogPostCategories(db, userId),
  }),
  auditLog: async (db, userId) => ({
    auditLog: await selectAuditRows(
      db,
      eq(auditLog.actorId, userId),
      (row) => row.targetType === 'user' && row.targetId === String(userId),
    ),
    auditLogAboutYou: await selectAuditRows(
      db,
      auditLogAboutSubject(db, userId),
      () => true,
    ),
  }),
};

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

  for (const query of Object.values(customQueries)) {
    Object.assign(result, await query(db, userId));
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
