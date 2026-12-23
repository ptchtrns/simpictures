import 'server-only';

import { alias } from 'drizzle-orm/pg-core';
import { and, desc, eq, lt, ne } from 'drizzle-orm';

import { db } from '../index';
import { addonDisplayName } from './data';
import {
  addons,
  airlines,
  comments,
  developers,
  pictures,
  reports,
  users,
} from '../schema';
import type {
  ReportKind,
  ReportStatus,
  ReportTargetType,
} from '@/schemas/report.schema';

const targetColumnKeys = {
  picture: 'pictureId',
  comment: 'commentId',
  user: 'userId',
  addon: 'addonId',
  airline: 'airlineId',
  developer: 'developerId',
} as const satisfies Record<
  ReportTargetType,
  keyof typeof reports.$inferInsert
>;

/*
 * What filing a report needs to know about its target. ownerId is the
 * account the target belongs to, null for catalog entries.
 */
export async function selectReportTarget(
  targetType: ReportTargetType,
  id: number,
): Promise<{
  ownerId: number | null;
  pictureStatus?: (typeof pictures.$inferSelect)['status'];
} | null> {
  switch (targetType) {
    case 'picture': {
      const [row] = await db
        .select({ ownerId: pictures.userId, pictureStatus: pictures.status })
        .from(pictures)
        .where(eq(pictures.id, id))
        .limit(1);
      return row ?? null;
    }
    case 'comment': {
      const [row] = await db
        .select({ ownerId: comments.userId })
        .from(comments)
        .where(and(eq(comments.id, id), eq(comments.isDeleted, false)))
        .limit(1);
      return row ?? null;
    }
    case 'user': {
      const [row] = await db
        .select({ ownerId: users.id })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      return row ?? null;
    }
    case 'addon': {
      const [row] = await db
        .select({ id: addons.id })
        .from(addons)
        .where(eq(addons.id, id))
        .limit(1);
      return row ? { ownerId: null } : null;
    }
    case 'airline': {
      const [row] = await db
        .select({ id: airlines.id })
        .from(airlines)
        .where(eq(airlines.id, id))
        .limit(1);
      return row ? { ownerId: null } : null;
    }
    case 'developer': {
      const [row] = await db
        .select({ id: developers.id })
        .from(developers)
        .where(eq(developers.id, id))
        .limit(1);
      return row ? { ownerId: null } : null;
    }
  }
}

export async function insertReport(values: {
  reporterId: number;
  kind: ReportKind;
  targetType: ReportTargetType;
  targetId: number;
  message: string;
}): Promise<number> {
  const [row] = await db
    .insert(reports)
    .values({
      reporterId: values.reporterId,
      kind: values.kind,
      targetType: values.targetType,
      [targetColumnKeys[values.targetType]]: values.targetId,
      message: values.message,
    })
    .returning({ id: reports.id });
  return row.id;
}

// Any appeal ever filed on the picture, a picture gets one
export async function selectHasRejectionAppeal(
  pictureId: number,
): Promise<boolean> {
  const rows = await db
    .select({ id: reports.id })
    .from(reports)
    .where(
      and(
        eq(reports.pictureId, pictureId),
        eq(reports.kind, 'rejection_appeal'),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/*
 * Resolves the picture's open appeal once its rejection is overturned.
 * Returns the IDs closed, for the audit log.
 */
export async function updateOpenRejectionAppealsResolved(
  pictureId: number,
  resolvedBy: number,
): Promise<number[]> {
  const rows = await db
    .update(reports)
    .set({
      status: 'resolved',
      resolvedBy,
      resolvedAt: new Date().toISOString(),
    })
    .where(
      and(
        eq(reports.pictureId, pictureId),
        eq(reports.kind, 'rejection_appeal'),
        eq(reports.status, 'open'),
      ),
    )
    .returning({ id: reports.id });
  return rows.map((row) => row.id);
}

export async function selectHasOpenReports(): Promise<boolean> {
  const rows = await db
    .select({ id: reports.id })
    .from(reports)
    .where(eq(reports.status, 'open'))
    .limit(1);
  return rows.length > 0;
}

/*
 * Moderation list, newest first. Open reports only, or every handled one.
 * Targets are joined for their display label, all null once deleted.
 */
export async function selectReports({
  open,
  kind,
  pictureId,
  cursor,
  limit,
}: {
  open: boolean;
  kind?: ReportKind;
  pictureId?: number;
  cursor?: number;
  limit: number;
}) {
  const reporter = alias(users, 'reporter');
  const resolver = alias(users, 'resolver');
  const targetUser = alias(users, 'target_user');
  const commentPicture = alias(pictures, 'comment_picture');

  return await db
    .select({
      id: reports.id,
      createdAt: reports.createdAt,
      kind: reports.kind,
      targetType: reports.targetType,
      message: reports.message,
      status: reports.status,
      resolvedAt: reports.resolvedAt,
      resolutionNote: reports.resolutionNote,
      reporterId: reports.reporterId,
      reporterUsername: reporter.username,
      resolverUsername: resolver.username,
      pictureId: reports.pictureId,
      picturePreviewUuid: pictures.previewUuid,
      pictureStatus: pictures.status,
      pictureImage: pictures.image,
      pictureStorageVersion: pictures.storageVersion,
      commentId: reports.commentId,
      commentContent: comments.content,
      commentPictureId: comments.pictureId,
      commentPicturePreviewUuid: commentPicture.previewUuid,
      userId: reports.userId,
      userUsername: targetUser.username,
      addonId: reports.addonId,
      addonName: addonDisplayName(addons.id, addons.name),
      airlineId: reports.airlineId,
      airlineName: airlines.name,
      developerId: reports.developerId,
      developerName: developers.name,
    })
    .from(reports)
    .innerJoin(reporter, eq(reporter.id, reports.reporterId))
    .leftJoin(resolver, eq(resolver.id, reports.resolvedBy))
    .leftJoin(pictures, eq(pictures.id, reports.pictureId))
    .leftJoin(comments, eq(comments.id, reports.commentId))
    .leftJoin(commentPicture, eq(commentPicture.id, comments.pictureId))
    .leftJoin(targetUser, eq(targetUser.id, reports.userId))
    .leftJoin(addons, eq(addons.id, reports.addonId))
    .leftJoin(airlines, eq(airlines.id, reports.airlineId))
    .leftJoin(developers, eq(developers.id, reports.developerId))
    .where(
      and(
        open ? eq(reports.status, 'open') : ne(reports.status, 'open'),
        kind ? eq(reports.kind, kind) : undefined,
        pictureId !== undefined ? eq(reports.pictureId, pictureId) : undefined,
        cursor !== undefined ? lt(reports.id, cursor) : undefined,
      ),
    )
    .orderBy(desc(reports.id))
    .limit(limit);
}

export type ReportRow = Awaited<ReturnType<typeof selectReports>>[number];

export async function selectReportById(id: number) {
  const reporter = alias(users, 'reporter');
  const targetUser = alias(users, 'target_user');

  const [row] = await db
    .select({
      id: reports.id,
      kind: reports.kind,
      targetType: reports.targetType,
      status: reports.status,
      reporterId: reports.reporterId,
      reporterUsername: reporter.username,
      pictureId: reports.pictureId,
      pictureImage: pictures.image,
      pictureStorageVersion: pictures.storageVersion,
      picturePreviewUuid: pictures.previewUuid,
      commentId: reports.commentId,
      commentPictureId: comments.pictureId,
      userId: reports.userId,
      userUsername: targetUser.username,
      addonId: reports.addonId,
      addonName: addonDisplayName(addons.id, addons.name),
      airlineId: reports.airlineId,
      airlineName: airlines.name,
      developerId: reports.developerId,
      developerName: developers.name,
    })
    .from(reports)
    .innerJoin(reporter, eq(reporter.id, reports.reporterId))
    .leftJoin(pictures, eq(pictures.id, reports.pictureId))
    .leftJoin(comments, eq(comments.id, reports.commentId))
    .leftJoin(targetUser, eq(targetUser.id, reports.userId))
    .leftJoin(addons, eq(addons.id, reports.addonId))
    .leftJoin(airlines, eq(airlines.id, reports.airlineId))
    .leftJoin(developers, eq(developers.id, reports.developerId))
    .where(eq(reports.id, id))
    .limit(1);
  return row ?? null;
}

/*
 * Closes an open report. Returns false when it was no longer open, so two
 * admins handling the same report cannot both act on it.
 */
export async function updateReportResolution(
  id: number,
  status: Exclude<ReportStatus, 'open'>,
  resolvedBy: number,
  resolutionNote: string | null,
): Promise<boolean> {
  const rows = await db
    .update(reports)
    .set({
      status,
      resolvedBy,
      resolvedAt: new Date().toISOString(),
      resolutionNote,
    })
    .where(and(eq(reports.id, id), eq(reports.status, 'open')))
    .returning({ id: reports.id });
  return rows.length > 0;
}
