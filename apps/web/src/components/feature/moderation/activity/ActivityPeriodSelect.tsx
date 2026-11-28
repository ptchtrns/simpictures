'use client';

import { usePathname, useRouter } from 'next/navigation';
import Select from '@/components/common/Select';
import {
  ACTIVITY_PERIODS,
  ACTIVITY_PERIOD_LABELS,
  DEFAULT_ACTIVITY_PERIOD,
  type ActivityPeriod,
} from '@/lib/utils/screenerActivity';

const ActivityPeriodSelect = ({ period }: { period: ActivityPeriod }) => {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Select
      id="activityPeriod"
      label="Period"
      value={String(period)}
      onChange={(e) => {
        const value = Number(e.target.value);
        router.push(
          value === DEFAULT_ACTIVITY_PERIOD
            ? pathname
            : `${pathname}?period=${value}`,
        );
      }}
      className="sm:w-56"
    >
      {ACTIVITY_PERIODS.map((value) => (
        <option key={value} value={value}>
          {ACTIVITY_PERIOD_LABELS[value]}
        </option>
      ))}
    </Select>
  );
};

export default ActivityPeriodSelect;
