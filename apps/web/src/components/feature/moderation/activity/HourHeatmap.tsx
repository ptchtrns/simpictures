'use client';

import {
  TooltipContent,
  TooltipRoot,
  TooltipTrigger,
} from '@/components/common/Tooltip';
import {
  formatCount,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';

const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// One blue, few actions lightest. Reversed in the dark theme, so few recede
// into its surface.
const STEPS = [
  'bg-[#cde2fb] dark:bg-[#104281]',
  'bg-[#9ec5f4] dark:bg-[#1c5cab]',
  'bg-[#6da7ec] dark:bg-[#2a78d6]',
  'bg-[#3987e5] dark:bg-[#5598e7]',
  'bg-[#256abf] dark:bg-[#86b6ef]',
  'bg-[#184f95] dark:bg-[#b7d3f6]',
];

const EMPTY = 'bg-sp-gray-100 dark:bg-sp-gray-800';

const pad = (hour: number) => hour.toString().padStart(2, '0');

const stepOf = (count: number, max: number) =>
  count === 0
    ? EMPTY
    : STEPS[
        Math.min(STEPS.length - 1, Math.floor((count / max) * STEPS.length))
      ];

/* Actions by weekday and hour, in UTC. */
const HourHeatmap = ({ grid }: { grid: number[][] }) => {
  const max = Math.max(1, ...grid.flat());

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <div className="grid min-w-[40rem] grid-cols-[6rem_repeat(24,minmax(0,1fr))] gap-[2px]">
          <span />
          {grid[0].map((_, hour) => (
            <span
              key={hour}
              className={cn('text-center tabular-nums', mutedText)}
            >
              {hour % 3 === 0 ? pad(hour) : ''}
            </span>
          ))}
          {grid.map((hours, weekday) => (
            <div key={weekday} className="contents">
              <span className={mutedText}>{WEEKDAYS[weekday]}</span>
              {hours.map((count, hour) => {
                const description = `${WEEKDAYS[weekday]} ${pad(hour)}:00 to ${pad((hour + 1) % 24)}:00 UTC, ${formatCount(count, 'action')}`;
                return (
                  <TooltipRoot key={hour}>
                    <TooltipTrigger
                      closeOnClick={false}
                      render={
                        <div
                          role="img"
                          aria-label={description}
                          className={cn('h-6 rounded-sm', stepOf(count, max))}
                        />
                      }
                    />
                    <TooltipContent>{description}</TooltipContent>
                  </TooltipRoot>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className={cn('flex items-center gap-2', mutedText)}>
        <span>Fewer</span>
        {[EMPTY, ...STEPS].map((step) => (
          <span
            key={step}
            aria-hidden="true"
            className={cn('size-4 rounded-sm', step)}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
};

export default HourHeatmap;
