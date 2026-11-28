'use client';

import Link from 'next/link';
import { USER_ROLE_LABELS, isUserRole } from '@simpictures/shared';
import BlockElement from '@/components/common/BlockElement';
import { formatDay, mutedText } from '@/components/feature/catalog/EntryBlocks';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  DEFAULT_ACTIVITY_PERIOD,
  type ActivityPeriod,
} from '@/lib/utils/screenerActivity';
import type { ScreenerActivity } from '@/services/moderation/screenerActivity.service';
import { ActivitySection } from './ActivityBlocks';
import ActivityPeriodSelect from './ActivityPeriodSelect';
import ReasonTable from './ReasonTable';
import ScreenerComparison from './ScreenerComparison';
import ScreenerEscalations from './ScreenerEscalations';
import ScreenerScreeningList from './ScreenerScreeningList';
import { MetricDefinitions } from './ScreenerActivityOverview';

const ScreenerActivityDetail = ({
  data,
  period,
  showOverviewLink,
}: {
  data: ScreenerActivity;
  period: ActivityPeriod;
  showOverviewLink: boolean;
}) => {
  const { screener } = data;
  const roles = screener.roles
    .filter(isUserRole)
    .map((role) => USER_ROLE_LABELS[role]);

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="flex flex-col gap-4 p-4">
        {showOverviewLink && (
          <Link
            href={
              period === DEFAULT_ACTIVITY_PERIOD
                ? '/moderation/activity'
                : `/moderation/activity?period=${period}`
            }
            className="link-underline w-fit"
          >
            All screeners
          </Link>
        )}
        <h1 className="text-xl font-bold">
          Screening activity of{' '}
          <Link
            href={`/member/${screener.username}`}
            className="hover:link-underline"
          >
            {screener.username}
          </Link>
        </h1>
        <div className="flex flex-col gap-1">
          <span>ID {screener.id}</span>
          <span>
            Roles: {roles.length > 0 ? roles.join(', ') : 'no screening role'}
          </span>
          <span>
            Last active:{' '}
            {screener.lastActiveAt
              ? displayTimestamp(new Date(screener.lastActiveAt))
              : 'never'}
          </span>
        </div>
        <p className={mutedText}>
          Numbers cover the period from {formatDay(data.since)}, the history
          below goes back to the first action. Times are in UTC.
        </p>
        <ActivityPeriodSelect period={period} />
      </BlockElement>

      <ScreenerComparison
        username={screener.username}
        stats={data.stats}
        team={data.team}
      />

      {data.reasons.length > 0 ? (
        <ReasonTable
          title="Rejection reasons"
          reasons={data.reasons}
          compareLabel="Team share"
        />
      ) : (
        <ActivitySection title="Rejection reasons">
          <p>No rejections in this period.</p>
        </ActivitySection>
      )}
      <p className={mutedText}>
        Share is of their rejections in the period, next to the share of all
        rejections. A reason cited far more often than by the team may point to
        a different reading of the guidelines.
      </p>

      <ActivitySection
        title="Escalations"
        description="Escalated pictures they voted on, with the decision taken. All time, latest first."
      >
        <ScreenerEscalations rows={data.escalations} />
      </ActivitySection>

      <ActivitySection
        title="History"
        description="Every screening action with its notes, newest first."
      >
        <ScreenerScreeningList
          screenerId={screener.id}
          initialPage={data.screenings}
        />
      </ActivitySection>

      <MetricDefinitions />
    </div>
  );
};

export default ScreenerActivityDetail;
