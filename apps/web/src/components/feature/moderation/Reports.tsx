'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import {
  faAngleDown,
  faBan,
  faCheck,
  faNoteSticky,
  faPen,
  faTrashCan,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';
import Select from '@/components/common/Select';
import Modal from '@/components/common/Modal';
import Textarea from '@/components/common/Textarea';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { Button } from '@/components/common/Button';
import { LabelDiv } from '@/components/common/Label';
import { Tab, Tabs } from '@/components/common/Tabs';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  REPORT_KINDS,
  REPORT_MESSAGE_MAX,
  REPORT_STATUSES,
  type ReportKind,
} from '@/schemas/report.schema';
import type { ReportRow } from '@/db/queries/reports';

// Also refreshed by the admin edit form, whose accept resolves appeals
export const REPORTS_QUERY_KEY = 'moderation-reports';

const fetchReports = async ({
  pageParam,
  handled,
  kind,
  pictureId,
}: {
  pageParam?: number;
  handled: boolean;
  kind: string;
  pictureId?: number;
}) => {
  const params = new URLSearchParams();
  if (pageParam !== undefined) params.set('cursor', String(pageParam));
  if (handled) params.set('handled', 'true');
  if (kind) params.set('kind', kind);
  if (pictureId !== undefined) params.set('picture', String(pictureId));
  return fetch(`/api/v1/moderation/reports?${params}`).then((r) => r.json());
};

const labelOf = <T extends string>(
  options: readonly { value: T; label: string }[],
  value: T,
) => options.find((option) => option.value === value)?.label ?? value;

// Unpublished pictures are only reachable by their preview uuid
const pictureHref = (
  id: number,
  status: string | null,
  previewUuid: string | null,
) =>
  status !== 'accepted' && previewUuid
    ? `/picture/preview/${previewUuid}`
    : `/picture/${id}`;

const linkClass = 'link-underline';

const ReportTarget = ({ report }: { report: ReportRow }) => {
  switch (report.targetType) {
    case 'picture':
      return report.pictureId ? (
        <Link
          href={pictureHref(
            report.pictureId,
            report.pictureStatus,
            report.picturePreviewUuid,
          )}
          className={linkClass}
        >
          Picture ID {report.pictureId}
        </Link>
      ) : (
        <span>Deleted picture</span>
      );
    case 'comment':
      return report.commentId ? (
        <span>
          Comment ID {report.commentId}
          {report.commentPictureId && (
            <>
              {' '}
              under{' '}
              <Link
                href={pictureHref(
                  report.commentPictureId,
                  null,
                  report.commentPicturePreviewUuid,
                )}
                className={linkClass}
              >
                picture ID {report.commentPictureId}
              </Link>
            </>
          )}
        </span>
      ) : (
        <span>Deleted comment</span>
      );
    case 'user':
      return report.userUsername ? (
        <span>
          Profile of{' '}
          <Link href={`/member/${report.userUsername}`} className={linkClass}>
            {report.userUsername}
          </Link>
        </span>
      ) : (
        <span>Deleted profile</span>
      );
    case 'addon':
      return report.addonId ? (
        <span>
          Addon{' '}
          <Link href={`/addon/${report.addonId}`} className={linkClass}>
            {report.addonName}
          </Link>
        </span>
      ) : (
        <span>Deleted addon</span>
      );
    case 'airline':
      return report.airlineId ? (
        <span>
          Airline{' '}
          <Link href={`/airline/${report.airlineId}`} className={linkClass}>
            {report.airlineName}
          </Link>
        </span>
      ) : (
        <span>Deleted airline</span>
      );
    case 'developer':
      return report.developerId ? (
        <span>
          Developer{' '}
          <Link href={`/developer/${report.developerId}`} className={linkClass}>
            {report.developerName}
          </Link>
        </span>
      ) : (
        <span>Deleted developer</span>
      );
  }
};

type Action = 'resolve' | 'dismiss';

const ResolveModal = ({
  report,
  action,
  onClose,
  onPicturePage,
}: {
  report: ReportRow;
  action: Action;
  onClose: () => void;
  onPicturePage: boolean;
}) => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [note, setNote] = useState('');
  const [inProgress, setInProgress] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deletesPicture =
    action === 'resolve' &&
    report.kind === 'deletion_request' &&
    report.pictureId !== null;
  // Appeals are only dismissed here, accepting the picture resolves them
  const deniesAppeal = report.kind === 'rejection_appeal';

  const title = deletesPicture
    ? 'Delete picture and resolve'
    : deniesAppeal
      ? 'Deny appeal'
      : action === 'resolve'
        ? 'Resolve'
        : 'Dismiss';

  const description = deletesPicture
    ? 'The picture is deleted with all its data, and the author is notified. This cannot be undone.'
    : deniesAppeal
      ? 'The rejection stands. The author is notified, together with your note if you write one.'
      : action === 'resolve'
        ? 'Mark this as handled. The reporter is notified, together with your note if you write one.'
        : 'Close this without action. The reporter is not notified, and the note is only visible to admins.';

  const handleConfirm = async () => {
    setInProgress(true);
    setError(null);
    const res = await fetch(`/api/v1/moderation/reports/${report.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: action === 'resolve' ? 'resolved' : 'dismissed',
        note: note.trim() || undefined,
      }),
    });

    if (!res.ok) {
      const response = await res.json();
      setError(response.message);
      setInProgress(false);
      return;
    }

    await queryClient.invalidateQueries({ queryKey: [REPORTS_QUERY_KEY] });
    // The edit page of a deleted picture is gone
    if (deletesPicture && onPicturePage) {
      router.push('/moderation/reports');
      return;
    }
    // Re-renders the moderation layout, whose open reports dot may clear
    router.refresh();
    onClose();
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      isNarrow
      closeOnBackgroundClick={false}
      label={title}
    >
      {inProgress && (
        <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
          <LoadingAnimationCircle />
        </div>
      )}
      <h2>{title}</h2>
      <p className="mt-1 mb-4 text-sp-gray-500 dark:text-sp-gray-400">
        {description}
      </p>
      <Textarea
        icon={faNoteSticky}
        id="report-resolution-note"
        name="note"
        rows={3}
        maxLength={REPORT_MESSAGE_MAX}
        placeholder={
          deniesAppeal
            ? 'Note to the author'
            : action === 'resolve'
              ? 'Note to the reporter'
              : 'Note for admins'
        }
        label="Note"
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="flex justify-end gap-4 mt-4">
        <Button
          text="Cancel"
          icon={faXmark}
          onClick={onClose}
          variant="neutral"
          disabled={inProgress}
        />
        <Button
          text={title}
          icon={
            deletesPicture ? faTrashCan : action === 'resolve' ? faCheck : faBan
          }
          onClick={handleConfirm}
          variant={deletesPicture || action === 'dismiss' ? 'red' : 'green'}
          disabled={inProgress}
        />
      </div>
      {error && <FormMessage className="mt-2">{error}</FormMessage>}
    </Modal>
  );
};

const ReportItem = ({
  report,
  onPicturePage = false,
}: {
  report: ReportRow;
  onPicturePage?: boolean;
}) => {
  const [action, setAction] = useState<Action | null>(null);
  const isAppeal = report.kind === 'rejection_appeal';
  // Drafts are not edited, and a deleted picture has nothing to edit
  const canEditPicture =
    !onPicturePage &&
    report.pictureId !== null &&
    (report.pictureStatus === 'queued' ||
      report.pictureStatus === 'accepted' ||
      report.pictureStatus === 'rejected');

  return (
    <li className="list-none border-b border-sp-gray-200 dark:border-sp-gray-600 last:border-b-0 py-3 px-4 flex flex-col gap-2">
      {action && (
        <ResolveModal
          report={report}
          action={action}
          onClose={() => setAction(null)}
          onPicturePage={onPicturePage}
        />
      )}
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <LabelDiv
          text={labelOf(REPORT_KINDS, report.kind)}
          className={
            report.kind === 'guidelines_violation'
              ? 'bg-sp-red-400 mb-0'
              : 'mb-0'
          }
        />
        <ReportTarget report={report} />
        <span className="ml-auto text-sp-gray-500 dark:text-sp-gray-300">
          {displayTimestamp(new Date(report.createdAt))}
        </span>
      </div>
      <span className="text-sp-gray-500 dark:text-sp-gray-300">
        Sent by{' '}
        <Link href={`/member/${report.reporterUsername}`} className={linkClass}>
          {report.reporterUsername}
        </Link>
        , user ID {report.reporterId}
      </span>
      {report.targetType === 'comment' && report.commentContent && (
        <blockquote className="border-l-2 border-sp-gray-200 dark:border-sp-gray-600 pl-3 text-sp-gray-500 dark:text-sp-gray-300 whitespace-pre-wrap">
          {report.commentContent}
        </blockquote>
      )}
      <p className="whitespace-pre-wrap break-words">{report.message}</p>
      {report.status === 'open' ? (
        <div className="flex flex-wrap justify-end gap-4">
          {canEditPicture && (
            <Button
              text="Edit picture"
              icon={faPen}
              variant="blue"
              size="small"
              href={`/moderation/picture/${report.pictureId}`}
            />
          )}
          <Button
            text={isAppeal ? 'Deny appeal' : 'Dismiss'}
            icon={faBan}
            variant={isAppeal ? 'red' : 'neutral'}
            size="small"
            onClick={() => setAction('dismiss')}
          />
          {!isAppeal && (
            <Button
              text={
                report.kind === 'deletion_request' && report.pictureId
                  ? 'Delete picture and resolve'
                  : 'Resolve'
              }
              icon={
                report.kind === 'deletion_request' && report.pictureId
                  ? faTrashCan
                  : faCheck
              }
              variant={
                report.kind === 'deletion_request' && report.pictureId
                  ? 'red'
                  : 'green'
              }
              size="small"
              onClick={() => setAction('resolve')}
            />
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1 text-sp-gray-500 dark:text-sp-gray-300">
          <span>
            {labelOf(REPORT_STATUSES, report.status)}
            {report.resolverUsername && <> by {report.resolverUsername}</>}
            {report.resolvedAt && (
              <> at {displayTimestamp(new Date(report.resolvedAt))}</>
            )}
          </span>
          {report.resolutionNote && (
            <span className="whitespace-pre-wrap">
              Note: {report.resolutionNote}
            </span>
          )}
        </div>
      )}
    </li>
  );
};

const Reports = () => {
  const [handled, setHandled] = useState(false);
  const [kind, setKind] = useState<ReportKind | ''>('');

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: [REPORTS_QUERY_KEY, handled, kind],
      queryFn: ({ pageParam }) => fetchReports({ pageParam, handled, kind }),
      getNextPageParam: (lastPage) =>
        lastPage.more ? lastPage.cursor : undefined,
      initialPageParam: undefined as number | undefined,
    });

  const reports: ReportRow[] =
    data?.pages.flatMap((page) => page.data ?? []) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">Reports & requests</h1>
        <p>
          Guidelines violations, edit requests, deletion requests and rejection
          appeals sent by members. Resolving notifies the reporter, dismissing
          does not. An appeal is resolved by accepting its picture from the edit
          page, and denying it notifies the author.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <Tabs className="sm:w-auto" gap={6}>
            <Tab active={!handled} onClick={() => setHandled(false)}>
              Open
            </Tab>
            <Tab active={handled} onClick={() => setHandled(true)}>
              Handled
            </Tab>
          </Tabs>
          <Select
            id="reportKind"
            label="Kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as ReportKind | '')}
            className="sm:w-72 sm:ml-auto"
          >
            <option value="">All kinds</option>
            {REPORT_KINDS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </BlockElement>

      <BlockElement>
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            <SkeletonElement className="h-12" />
            <SkeletonElement className="h-12" />
            <SkeletonElement className="h-12" />
          </div>
        ) : reports.length === 0 ? (
          <p className="p-4">
            {handled
              ? 'Nothing has been handled yet.'
              : 'No open reports or requests.'}
          </p>
        ) : (
          <ul className="flex flex-col">
            {reports.map((report) => (
              <ReportItem key={report.id} report={report} />
            ))}
          </ul>
        )}
      </BlockElement>

      {hasNextPage && (
        <Button
          icon={faAngleDown}
          text={isFetchingNextPage ? 'Loading...' : 'More'}
          variant="blue"
          size="small"
          className="w-fit"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        />
      )}
    </div>
  );
};

/* The open reports on one picture, for its admin edit page */
export const PictureReports = ({ pictureId }: { pictureId: number }) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: [REPORTS_QUERY_KEY, 'picture', pictureId],
      queryFn: ({ pageParam }) =>
        fetchReports({ pageParam, handled: false, kind: '', pictureId }),
      getNextPageParam: (lastPage) =>
        lastPage.more ? lastPage.cursor : undefined,
      initialPageParam: undefined as number | undefined,
    });

  const reports: ReportRow[] =
    data?.pages.flatMap((page) => page.data ?? []) ?? [];
  if (reports.length === 0) return null;

  return (
    <BlockElement className="flex flex-col">
      <h2 className="text-lg font-bold px-4 pt-4">Open reports & requests</h2>
      <ul className="flex flex-col">
        {reports.map((report) => (
          <ReportItem key={report.id} report={report} onPicturePage />
        ))}
      </ul>
      {hasNextPage && (
        <Button
          icon={faAngleDown}
          text={isFetchingNextPage ? 'Loading...' : 'More'}
          variant="blue"
          size="small"
          className="w-fit m-4"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        />
      )}
    </BlockElement>
  );
};

export default Reports;
