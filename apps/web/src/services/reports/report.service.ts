import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import sendNotification from '@/services/notification.service';
import removePicture from '@/services/submissions/removeSubmission.service';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  insertReport,
  selectHasRejectionAppeal,
  selectReportById,
  selectReports,
  selectReportTarget,
  updateReportResolution,
} from '@/db/queries/reports';
import type {
  CreateReportInput,
  ReportKind,
  ResolveReportInput,
} from '@/schemas/report.schema';

const PAGE_SIZE = 30;

// Drizzle wraps the driver error, the Postgres code is on its cause
function isUniqueViolation(error: unknown) {
  return (
    error instanceof Error &&
    (error.cause as { code?: string } | undefined)?.code === '23505'
  );
}

/*
 * Anyone active may report what they can see. Guidelines violations are not
 * filed on one's own content, and only the author may ask for an accepted
 * picture to be deleted (earlier states they remove themselves). A rejected
 * picture gets one appeal, filed by its author.
 */
export async function createReport(
  user: SessionUserRow,
  input: CreateReportInput,
) {
  const target = await selectReportTarget(input.targetType, input.targetId);
  if (!target) return err({ reason: 'TargetNotFound' as const });

  const isOwner = target.ownerId === user.id;

  if (input.targetType === 'picture') {
    const status = target.pictureStatus;
    const visible =
      status === 'accepted' ||
      status === 'queued' ||
      (status === 'rejected' && (isOwner || sessionUserIsStaff(user)));
    if (!visible) return err({ reason: 'TargetNotFound' as const });
  }

  if (input.kind === 'guidelines_violation' && isOwner) {
    return err({ reason: 'OwnTarget' as const });
  }

  if (
    input.kind === 'deletion_request' &&
    (!isOwner || target.pictureStatus !== 'accepted')
  ) {
    return err({ reason: 'Forbidden' as const });
  }

  if (input.kind === 'rejection_appeal') {
    if (!isOwner || target.pictureStatus !== 'rejected') {
      return err({ reason: 'Forbidden' as const });
    }
    if (await selectHasRejectionAppeal(input.targetId)) {
      return err({ reason: 'AlreadyAppealed' as const });
    }
  }

  let reportId: number;
  try {
    reportId = await insertReport({ reporterId: user.id, ...input });
  } catch (error) {
    // uq_reports_open_per_target
    if (isUniqueViolation(error)) {
      return err({ reason: 'AlreadyReported' as const });
    }
    throw error;
  }

  await auditLogger({
    action: 'report.create',
    targetType: 'report',
    targetId: reportId,
    actorId: user.id,
    metadata: { reportKind: input.kind, reportTargetType: input.targetType },
  });

  return ok(undefined);
}

export async function getReports({
  open,
  kind,
  pictureId,
  cursor,
}: {
  open: boolean;
  kind?: ReportKind;
  pictureId?: number;
  cursor?: number;
}) {
  const rows = await selectReports({
    open,
    kind,
    pictureId,
    cursor,
    limit: PAGE_SIZE + 1,
  });

  const more = rows.length > PAGE_SIZE;
  if (more) rows.pop();
  const lastRow = rows[rows.length - 1];

  return ok({ rows, cursor: lastRow?.id, more });
}

const KIND_NOUNS: Record<ReportKind, string> = {
  guidelines_violation: 'report',
  edit_request: 'edit request',
  deletion_request: 'deletion request',
  rejection_appeal: 'rejection appeal',
};

type ReportForResolution = NonNullable<
  Awaited<ReturnType<typeof selectReportById>>
>;

// E.g. "edit request on picture ID 12"
function describeReport(report: ReportForResolution) {
  const noun = KIND_NOUNS[report.kind];
  switch (report.targetType) {
    case 'picture':
      return `${noun} on picture ID ${report.pictureId}`;
    case 'comment':
      return `${noun} on comment ID ${report.commentId}`;
    case 'user':
      return report.userUsername
        ? `${noun} on the profile of ${report.userUsername}`
        : `${noun} on a profile`;
    case 'addon':
      return report.addonName
        ? `${noun} on the addon ${report.addonName}`
        : `${noun} on an addon`;
    case 'airline':
      return report.airlineName
        ? `${noun} on the airline ${report.airlineName}`
        : `${noun} on an airline`;
    case 'developer':
      return report.developerName
        ? `${noun} on the developer ${report.developerName}`
        : `${noun} on a developer`;
  }
}

// Falls back to the reporter's profile once the target is gone
function reportLink(report: ReportForResolution) {
  const fallback = `/member/${report.reporterUsername}`;
  switch (report.targetType) {
    case 'picture':
      return report.pictureId ? `/picture/${report.pictureId}` : fallback;
    case 'comment':
      return report.commentPictureId
        ? `/picture/${report.commentPictureId}`
        : fallback;
    case 'user':
      return report.userUsername ? `/member/${report.userUsername}` : fallback;
    case 'addon':
      return report.addonId ? `/addon/${report.addonId}` : fallback;
    case 'airline':
      return report.airlineId ? `/airline/${report.airlineId}` : fallback;
    case 'developer':
      return report.developerId ? `/developer/${report.developerId}` : fallback;
  }
}

/*
 * Resolving a deletion request deletes the picture first, so a failed
 * deletion leaves the request open to retry. Only resolved reports notify
 * the reporter, dismissed ones close silently.
 *
 * Appeals are the exception. One is resolved only by accepting its picture
 * (acceptSubmission), and dismissing it denies the appeal, which the author
 * is told about.
 */
export async function resolveReport(
  admin: SessionUserRow,
  id: number,
  input: ResolveReportInput,
) {
  const report = await selectReportById(id);
  if (!report) return err({ reason: 'NotFound' as const });
  if (report.status !== 'open') {
    return err({ reason: 'AlreadyHandled' as const });
  }
  const isAppeal = report.kind === 'rejection_appeal';
  if (isAppeal && input.status === 'resolved') {
    return err({ reason: 'AppealResolvedByAccepting' as const });
  }

  const deletesPicture =
    input.status === 'resolved' &&
    report.kind === 'deletion_request' &&
    report.pictureId !== null;

  if (deletesPicture) {
    const [removeError] = await removePicture(String(report.pictureId), admin);
    // Already gone, e.g. a second admin resolving the same request
    if (removeError && removeError.reason !== 'PictureNotFound') {
      return err({ reason: 'DeletionFailed' as const });
    }
  }

  const note = input.note || null;
  const updated = await updateReportResolution(
    id,
    input.status,
    admin.id,
    note,
  );
  if (!updated) return err({ reason: 'AlreadyHandled' as const });

  await auditLogger({
    action: input.status === 'resolved' ? 'report.resolve' : 'report.dismiss',
    targetType: 'report',
    targetId: id,
    actorId: admin.id,
    metadata: {
      reportKind: report.kind,
      reportTargetType: report.targetType,
    },
  });

  if (input.status === 'resolved') {
    const subject = describeReport(report);
    const picture =
      !deletesPicture && report.pictureImage
        ? {
            storageVersion: report.pictureStorageVersion as 1 | 2,
            image: report.pictureImage,
          }
        : null;

    await sendNotification({
      userId: report.reporterId,
      codename: 'report_resolved',
      instance: id,
      text: `Your ${subject} was resolved.`,
      link: deletesPicture
        ? `/member/${report.reporterUsername}`
        : reportLink(report),
      picture,
      email: { subject, resolutionNote: note },
    });
  }

  if (isAppeal) {
    const subject = describeReport(report);
    await sendNotification({
      userId: report.reporterId,
      codename: 'appeal_denied',
      instance: id,
      text: `Your ${subject} was reviewed, the rejection stands.`,
      link: report.picturePreviewUuid
        ? `/picture/preview/${report.picturePreviewUuid}`
        : `/member/${report.reporterUsername}`,
      picture: report.pictureImage
        ? {
            storageVersion: report.pictureStorageVersion as 1 | 2,
            image: report.pictureImage,
          }
        : null,
      email: { subject, resolutionNote: note },
    });
  }

  return ok(undefined);
}
