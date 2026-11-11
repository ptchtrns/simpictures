'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import { faAngleDown, faUser } from '@fortawesome/free-solid-svg-icons';
import {
  AUDIT_ACTIONS,
  AUDIT_ACTION_LABELS,
  type AuditAction,
  type AuditMetadata,
} from '@simpictures/shared';
import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';
import Select from '@/components/common/Select';
import Input from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';

type AuditLogEntry = {
  id: number;
  createdAt: string;
  actorId: number | null;
  actorUsername: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: AuditMetadata | null;
};

const fetchAuditLog = async ({
  pageParam,
  action,
  actor,
}: {
  pageParam?: number;
  action: string;
  actor: string;
}) => {
  const params = new URLSearchParams();
  if (pageParam !== undefined) params.set('cursor', String(pageParam));
  if (action) params.set('action', action);
  if (actor) params.set('actor', actor);
  return fetch(`/api/v1/moderation/audit-log?${params}`).then((r) => r.json());
};

function actionLabel(action: string) {
  return AUDIT_ACTION_LABELS[action as AuditAction] ?? action;
}

/**
 * Pictures are addressed by preview uuid while unpublished, so prefer that
 * link when the entry carries one.
 */
function targetHref(entry: AuditLogEntry): string | null {
  if (entry.targetId === null) return null;
  switch (entry.targetType) {
    case 'picture':
      return entry.metadata?.previewUuid
        ? `/picture/preview/${entry.metadata.previewUuid}`
        : `/picture/${entry.targetId}`;
    case 'comment':
      return entry.metadata?.pictureId
        ? `/picture/${entry.metadata.pictureId}`
        : null;
    case 'user':
      return entry.metadata?.username
        ? `/member/${entry.metadata.username}`
        : null;
    case 'airline':
      return `/airline/${entry.targetId}`;
    case 'addon':
      return `/addon/${entry.targetId}`;
    case 'developer':
      return `/developer/${entry.targetId}`;
    case 'addon_group':
      return `/addon-group/${entry.targetId}`;
    case 'aircraft':
      // Redirects to the addon the aircraft was copied into
      return `/aircraft/${entry.targetId}`;
    case 'report':
      return '/moderation/reports';
    default:
      return null;
  }
}

const AuditLogRow = ({ entry }: { entry: AuditLogEntry }) => {
  const href = targetHref(entry);
  const details = useMemo(() => {
    const metadata = entry.metadata;
    if (!metadata) return [];
    const parts: string[] = [];
    if (metadata.catalogName) parts.push(`name: ${metadata.catalogName}`);
    if (metadata.authorUsername)
      parts.push(`author: ${metadata.authorUsername}`);
    if (metadata.rejectionReasons?.length)
      parts.push(`reasons: ${metadata.rejectionReasons.join(', ')}`);
    if (metadata.decision) parts.push(`decision: ${metadata.decision}`);
    if (metadata.vote) parts.push(`vote: ${metadata.vote}`);
    if (metadata.imageType) parts.push(`image: ${metadata.imageType}`);
    if (metadata.failureReason) parts.push(`reason: ${metadata.failureReason}`);
    if (metadata.aiSignals?.length)
      parts.push(`markers: ${metadata.aiSignals.join(', ')}`);
    if (metadata.reportKind) parts.push(`kind: ${metadata.reportKind}`);
    if (metadata.reportTargetType)
      parts.push(`about: ${metadata.reportTargetType}`);
    return parts;
  }, [entry.metadata]);

  return (
    <li className="list-none border-b border-sp-gray-200 dark:border-sp-gray-600 last:border-b-0 py-3 px-4 flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-bold">{actionLabel(entry.action)}</span>
        <span className="text-sm">
          by{' '}
          {entry.actorUsername ? (
            <Link
              href={`/member/${entry.actorUsername}`}
              className="underline underline-offset-2"
            >
              {entry.actorUsername}
            </Link>
          ) : (
            'system'
          )}
        </span>
        <span className="text-sm ml-auto text-sp-gray-500 dark:text-sp-gray-300">
          {displayTimestamp(new Date(entry.createdAt))}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span>
          {entry.targetType}
          {entry.targetId !== null && ' ID '}
          {href ? (
            <Link href={href} className="underline underline-offset-2">
              {entry.targetId}
            </Link>
          ) : (
            entry.targetId
          )}
        </span>
        {details.length > 0 && (
          <span className="text-sp-gray-500 dark:text-sp-gray-300">
            {details.join(', ')}
          </span>
        )}
      </div>
    </li>
  );
};

const AuditLog = () => {
  const [action, setAction] = useState('');
  const [actorInput, setActorInput] = useState('');
  const [actor, setActor] = useState('');

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: ['audit-log', action, actor],
      queryFn: ({ pageParam }) => fetchAuditLog({ pageParam, action, actor }),
      getNextPageParam: (lastPage) =>
        lastPage.more ? lastPage.cursor : undefined,
      initialPageParam: undefined as number | undefined,
    });

  const entries: AuditLogEntry[] =
    data?.pages.flatMap((page) => page.data ?? []) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="flex flex-col gap-4 p-4">
        <h1 className="text-xl font-bold">Audit log</h1>
        <p>
          Every moderation and account action recorded by the platform, newest
          first. Entries without an actor were written by the platform itself
          (image processing callbacks and other automated jobs).
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Select
            id="auditAction"
            label="Action"
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="sm:w-72"
          >
            <option value="">All actions</option>
            {AUDIT_ACTIONS.map((value) => (
              <option key={value} value={value}>
                {AUDIT_ACTION_LABELS[value]}
              </option>
            ))}
          </Select>
          <form
            className="grow"
            onSubmit={(e) => {
              e.preventDefault();
              setActor(actorInput.trim());
            }}
          >
            <Input
              icon={faUser}
              type="text"
              id="auditActor"
              placeholder="Username"
              label="Actor"
              maxLength={100}
              value={actorInput}
              onChange={(e) => setActorInput(e.target.value)}
            />
          </form>
        </div>
      </BlockElement>

      <BlockElement>
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4">
            <SkeletonElement className="h-12" />
            <SkeletonElement className="h-12" />
            <SkeletonElement className="h-12" />
          </div>
        ) : entries.length === 0 ? (
          <p className="p-4">No entries match these filters.</p>
        ) : (
          <ul className="flex flex-col">
            {entries.map((entry) => (
              <AuditLogRow key={entry.id} entry={entry} />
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

export default AuditLog;
