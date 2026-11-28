'use client';

import { useState } from 'react';
import { Tab, Tabs } from '@/components/common/Tabs';
import {
  TooltipContent,
  TooltipRoot,
  TooltipTrigger,
} from '@/components/common/Tooltip';
import {
  formatNumber,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';

export type ChartSeries = {
  key: string;
  label: string;
  // Background classes for light and dark themes
  className: string;
};

export type ChartColumn = {
  key: string;
  // Under the axis
  label: string;
  // In the tooltip and the table
  title: string;
  values: Record<string, number>;
};

// Most columns get no axis label, as they would overlap
const AXIS_LABELS = 6;

// Clean tick values, about four of them above zero
function axisTicks(max: number) {
  const raw = Math.max(max, 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ?? raw,
  );
  const top = Math.ceil(Math.max(max, 1) / step) * step;
  const ticks: number[] = [];
  for (let tick = 0; tick <= top; tick += step) ticks.push(tick);
  return { ticks, top };
}

function labelledIndexes(count: number) {
  if (count <= AXIS_LABELS) return new Set([...Array(count).keys()]);
  const step = (count - 1) / (AXIS_LABELS - 1);
  return new Set(
    Array.from({ length: AXIS_LABELS }, (_, i) => Math.round(i * step)),
  );
}

const total = (column: ChartColumn, series: ChartSeries[]) =>
  series.reduce((sum, s) => sum + (column.values[s.key] ?? 0), 0);

const Swatch = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={cn('size-3 shrink-0 rounded-sm', className)}
  />
);

const Plot = ({
  columns,
  series,
}: {
  columns: ChartColumn[];
  series: ChartSeries[];
}) => {
  const { ticks, top } = axisTicks(
    Math.max(0, ...columns.map((column) => total(column, series))),
  );
  const labelled = labelledIndexes(columns.length);
  const percent = (value: number) => `${(value / top) * 100}%`;

  return (
    <div aria-hidden="true" className="flex flex-col gap-1">
      <div className="flex gap-2">
        <div
          className={cn('relative h-48 w-10 shrink-0 tabular-nums', mutedText)}
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2"
              style={{ bottom: percent(tick) }}
            >
              {formatNumber(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-48 grow">
          {ticks.map((tick) => (
            <div
              key={tick}
              className={cn(
                'absolute inset-x-0 border-t',
                tick === 0
                  ? 'border-sp-gray-300 dark:border-sp-gray-500'
                  : 'border-sp-gray-200 dark:border-sp-gray-600',
              )}
              style={{ bottom: percent(tick) }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {columns.map((column) => {
              const shown = series.filter((s) => column.values[s.key] > 0);
              return (
                <TooltipRoot key={column.key}>
                  <TooltipTrigger
                    closeOnClick={false}
                    render={
                      <div className="flex h-full min-w-0 flex-1 items-end justify-center rounded-t hover:bg-sp-gray-200/60 dark:hover:bg-sp-gray-600/60" />
                    }
                  >
                    <div
                      className="flex w-full max-w-6 flex-col-reverse gap-[2px]"
                      style={{ height: percent(total(column, series)) }}
                    >
                      {shown.map((s, index) => (
                        <div
                          key={s.key}
                          className={cn(
                            'w-full min-h-px',
                            s.className,
                            index === shown.length - 1 && 'rounded-t',
                          )}
                          style={{ flex: `${column.values[s.key]} 1 0` }}
                        />
                      ))}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <span className="block">{column.title}</span>
                    {series.map((s) => (
                      <span key={s.key} className="block font-normal">
                        {series.length > 1 && `${s.label}: `}
                        {formatNumber(column.values[s.key] ?? 0)}
                      </span>
                    ))}
                  </TooltipContent>
                </TooltipRoot>
              );
            })}
          </div>
        </div>
      </div>
      <div className={cn('relative ml-12 h-6', mutedText)}>
        {columns.map(
          (column, index) =>
            labelled.has(index) && (
              <span
                key={column.key}
                className="absolute top-0 -translate-x-1/2 whitespace-nowrap"
                style={{ left: `${((index + 0.5) / columns.length) * 100}%` }}
              >
                {column.label}
              </span>
            ),
        )}
      </div>
    </div>
  );
};

const ChartTable = ({
  columns,
  series,
  columnHeader,
}: {
  columns: ChartColumn[];
  series: ChartSeries[];
  columnHeader: string;
}) => {
  const cell = 'py-2 pl-4 first:pl-0 text-right tabular-nums';
  const row = 'border-b border-sp-gray-200 dark:border-sp-gray-600';
  return (
    <div className="max-h-96 overflow-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className={row}>
            <th scope="col" className={cn('py-2 font-normal', mutedText)}>
              {columnHeader}
            </th>
            {series.map((s) => (
              <th
                key={s.key}
                scope="col"
                className={cn(cell, 'font-normal', mutedText)}
              >
                {s.label}
              </th>
            ))}
            {series.length > 1 && (
              <th scope="col" className={cn(cell, 'font-normal', mutedText)}>
                Total
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {columns.map((column) => (
            <tr key={column.key} className={cn(row, 'last:border-b-0')}>
              <th
                scope="row"
                className="py-2 pr-4 font-normal whitespace-nowrap"
              >
                {column.title}
              </th>
              {series.map((s) => (
                <td key={s.key} className={cell}>
                  {formatNumber(column.values[s.key] ?? 0)}
                </td>
              ))}
              {series.length > 1 && (
                <td className={cn(cell, 'font-semibold')}>
                  {formatNumber(total(column, series))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/*
 * Columns stacked by series, with a table of the same numbers. A single
 * series needs no legend, the section title names it.
 */
const ColumnChart = ({
  columns,
  series,
  columnHeader,
  label,
}: {
  columns: ChartColumn[];
  series: ChartSeries[];
  // Title of the table's first column, e.g. "Day"
  columnHeader: string;
  // What the chart shows, for screen readers
  label: string;
}) => {
  const [view, setView] = useState<'chart' | 'table'>('chart');

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {series.length > 1 ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-2 list-none">
                <Swatch className={s.className} />
                <span>{s.label}</span>
                <span className={cn('tabular-nums', mutedText)}>
                  {formatNumber(
                    columns.reduce((sum, c) => sum + (c.values[s.key] ?? 0), 0),
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <span />
        )}
        <div className="w-fit">
          <Tabs gap={6}>
            <Tab active={view === 'chart'} onClick={() => setView('chart')}>
              Chart
            </Tab>
            <Tab active={view === 'table'} onClick={() => setView('table')}>
              Table
            </Tab>
          </Tabs>
        </div>
      </div>
      {view === 'chart' ? (
        <figure aria-label={label} className="m-0">
          <Plot columns={columns} series={series} />
          <figcaption className="sr-only">
            {label}, switch to the table for the numbers
          </figcaption>
        </figure>
      ) : (
        <ChartTable
          columns={columns}
          series={series}
          columnHeader={columnHeader}
        />
      )}
    </div>
  );
};

export default ColumnChart;
