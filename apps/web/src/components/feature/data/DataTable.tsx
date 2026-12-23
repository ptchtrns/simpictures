'use client';

import {
  Fragment,
  type Key,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';

import BlockElement from '@/components/common/BlockElement';
import { Button } from '@/components/common/Button';
import { RoundedButtonDiv } from '@/components/common/RoundedButton';
import CountryLink from '@/components/feature/catalog/CountryLink';
import {
  EntryLink,
  formatCount,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { useHash } from '@/lib/hooks/useHash';
import { cn } from '@/lib/utils/cn';
import type { DataGroup } from '@/services/data/data.service';

export type DataColumn<T> = {
  label: string;
  // Null for a blank cell, left out in a narrow table
  cell: (row: T) => ReactNode;
  // Aligned right
  numeric?: boolean;
  // Button aligned right, without a visible label
  action?: boolean;
};

type TableProps<T> = {
  // The first one is the entry itself
  columns: DataColumn<T>[];
  rowKey: (row: T, index: number) => Key;
};

const isBlank = (content: ReactNode) => content === null || content === '';

// Takes the spare width in a compact table, buttons stay on the right.
const lastDataColumn = (columns: { action?: boolean }[]) =>
  columns.findLastIndex(({ action }) => !action);

// Left out under the last row, as the card has its own.
const border =
  'border-b border-sp-gray-200 dark:border-sp-gray-600 group-last/body:last:border-b-0';

/* Card with the column titles. Rows turn into stacked blocks in narrow ones. */
const TableShell = ({
  columns,
  caption,
  footer,
  compact,
  children,
}: {
  columns: { label: string; numeric?: boolean; action?: boolean }[];
  // Content of the title row
  caption?: ReactNode;
  // Below the rows
  footer?: ReactNode;
  // Column titles for screen readers only, columns as narrow as their content
  compact?: boolean;
  children: ReactNode;
}) => {
  const spareWidthColumn = lastDataColumn(columns);
  return (
    <BlockElement className="@container overflow-x-auto">
      <table className="block @3xl:table w-full border-collapse text-left">
        {caption && (
          <caption
            className={cn(
              'block @3xl:table-caption px-4 @3xl:px-6 py-3 text-left break-words bg-sp-gray-100 dark:bg-sp-gray-800',
              border,
            )}
          >
            {caption}
          </caption>
        )}
        <thead className="hidden @3xl:table-header-group">
          <tr className={cn(!compact && border)}>
            {columns.map(({ label, numeric, action }, index) => (
              <th
                key={label}
                scope="col"
                className={cn(
                  'px-3 py-3 first:pl-6 last:pr-6 font-normal whitespace-nowrap',
                  mutedText,
                  numeric && 'text-right',
                  compact && 'p-0 first:pl-0 last:pr-0',
                  compact && index === spareWidthColumn && 'w-full',
                )}
              >
                <span className={cn((action || compact) && 'sr-only')}>
                  {label}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {children}
      </table>
      {footer && (
        <div className="px-4 @3xl:px-6 py-3 border-t border-sp-gray-200 dark:border-sp-gray-600">
          {footer}
        </div>
      )}
    </BlockElement>
  );
};

const Rows = <T,>({
  rows,
  columns: [title, ...columns],
  rowKey,
  compact,
}: TableProps<T> & { rows: T[]; compact?: boolean }) => {
  const hasAction = columns.some(({ action }) => action);
  // Columns before the one with the spare width keep to one line, as they
  // would otherwise shrink to their longest word
  const spareWidthColumn = lastDataColumn([title, ...columns]);
  const nowrap = (index: number) =>
    compact && index < spareWidthColumn && '@3xl:whitespace-nowrap';
  return rows.map((row, index) => (
    <tr
      key={rowKey(row, index)}
      className={cn(
        'relative flex flex-wrap gap-x-4 px-4 py-3 @3xl:table-row @3xl:p-0 hover:bg-sp-gray-100 dark:hover:bg-sp-gray-800',
        border,
      )}
    >
      <th
        scope="row"
        className={cn(
          'w-full @3xl:w-auto @3xl:px-3 @3xl:py-2.5 @3xl:pl-6 font-semibold break-words @3xl:align-top',
          // Room for the button in stacked rows
          hasAction && 'pr-28',
          nowrap(0),
        )}
      >
        {title.cell(row)}
      </th>
      {columns.map(({ label, cell, numeric, action }, index) => {
        const content = cell(row);
        const blank = isBlank(content);
        return (
          <td
            key={label}
            className={cn(
              '@3xl:table-cell @3xl:px-3 @3xl:py-2.5 @3xl:last:pr-6 @3xl:align-top',
              blank && 'hidden',
              numeric && '@3xl:text-right tabular-nums',
              nowrap(index + 1),
              // On the title line of stacked rows. Less padding keeps the row
              // about as tall as one of text.
              action &&
                'absolute right-4 top-1.5 @3xl:static @3xl:w-px @3xl:py-1 @3xl:text-right whitespace-nowrap',
            )}
          >
            {!blank && (
              <>
                {!action && (
                  <span className={cn('@3xl:hidden', mutedText)}>
                    {label}:{' '}
                  </span>
                )}
                {content}
              </>
            )}
          </td>
        );
      })}
    </tr>
  ));
};

/*
 * Titles of rows that are not shown, so that crawlers find the links in them
 * before the table is expanded.
 */
const HiddenTitles = ({ children }: { children: ReactNode }) => (
  <tr hidden>
    <td>{children}</td>
  </tr>
);

const rowTitles = <T,>(
  rows: T[],
  { columns: [title], rowKey }: TableProps<T>,
) =>
  rows.map((row, index) => (
    <Fragment key={rowKey(row, index)}>{title.cell(row)}</Fragment>
  ));

/*
 * Entries as table rows under a title. Left out when there are none, as are
 * columns that are blank in every row.
 */
export const DataTable = <T,>({
  title,
  noun,
  rows,
  rowKey,
  maxRows,
  compact,
  columns: [entry, ...columns],
}: TableProps<T> & {
  title: string;
  // Singular name of an entry, e.g. "addon", shows their count
  noun?: string;
  rows: T[];
  // Rows shown until the table is expanded, all without it
  maxRows?: number;
  // For short tables on entry pages, whose columns need no titles
  compact?: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);
  if (rows.length === 0) return null;
  const collapsible = maxRows !== undefined && rows.length > maxRows;
  const shown = [
    entry,
    ...columns.filter(({ cell }) => rows.some((row) => !isBlank(cell(row)))),
  ];

  return (
    <TableShell
      columns={shown}
      compact={compact}
      caption={
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="text-lg font-bold">{title}</h2>
          {noun && (
            <span className={mutedText}>{formatCount(rows.length, noun)}</span>
          )}
        </div>
      }
      footer={
        collapsible && (
          <Button
            icon={expanded ? faChevronUp : faChevronDown}
            text={expanded ? 'Show less' : `Show all ${rows.length}`}
            onClick={() => setExpanded(!expanded)}
          />
        )
      }
    >
      <tbody className="group/body block @3xl:table-row-group">
        <Rows
          rows={collapsible && !expanded ? rows.slice(0, maxRows) : rows}
          columns={shown}
          rowKey={rowKey}
          compact={compact}
        />
        {collapsible && !expanded && (
          <HiddenTitles>
            {rowTitles(rows.slice(maxRows), { columns: shown, rowKey })}
          </HiddenTitles>
        )}
      </tbody>
    </TableShell>
  );
};

/* Tables side by side on wide screens, a lone one in the last row full width. */
export const DataTableGrid = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:*:grow lg:*:basis-[calc(50%-0.5rem)] *:min-w-0">
    {children}
  </div>
);

type AnyGroup = DataGroup<unknown>;

/* Title of a group, linked to the page of its entry. */
const GroupTitle = ({
  group: { title, countryCode, href },
}: {
  group: AnyGroup;
}) => {
  const link = countryCode ? (
    <CountryLink code={countryCode} />
  ) : (
    href && <EntryLink href={href}>{title}</EntryLink>
  );
  // Above the toggle that covers the rest of the group's row
  return link ? <span className="relative z-1">{link}</span> : title;
};

const GroupNote = ({ group: { note } }: { group: AnyGroup }) =>
  note && <span className={cn('ml-3 font-normal', mutedText)}>{note}</span>;

const countRows = <T,>({ rows, groups = [] }: DataGroup<T>): number =>
  rows.length + groups.reduce((total, group) => total + countRows(group), 0);

/* Whether the page URL points to the anchor, scrolls to the element if so. */
const useAnchorTarget = (anchor: string | undefined) => {
  const ref = useRef<HTMLTableSectionElement>(null);
  const scrolled = useRef(false);
  const hash = useHash();
  const targeted = !!anchor && hash === anchor;

  // The router scrolls before the table has loaded and the group is expanded.
  // Once only, so going back to the page keeps its scroll position.
  useEffect(() => {
    if (targeted && !scrolled.current) ref.current?.scrollIntoView();
    scrolled.current = targeted;
  }, [targeted]);

  return { ref, targeted };
};

type GroupProps<T> = TableProps<T> & {
  // Singular name of an entry, e.g. "addon"
  noun: string;
};

/* Title row of a group, expands the rows and subgroups under it. */
const CollapsibleGroup = <T,>({
  group,
  noun,
  ...table
}: GroupProps<T> & { group: DataGroup<T> }) => {
  const { ref, targeted } = useAnchorTarget(group.anchor);
  // Null until toggled
  const [toggled, setToggled] = useState<boolean | null>(null);
  const rowCount = countRows(group);
  const open = rowCount > 0 && (toggled ?? targeted);
  const colSpan = table.columns.length;

  return (
    <tbody
      ref={ref}
      id={group.anchor}
      className="group/body block @3xl:table-row-group scroll-mt-20"
    >
      <tr
        className={cn(
          'block @3xl:table-row bg-sp-gray-100 dark:bg-sp-gray-800',
          border,
        )}
      >
        <th
          scope="rowgroup"
          colSpan={colSpan}
          className="block @3xl:table-cell break-words"
        >
          <div className="group relative flex items-center justify-between gap-4 px-4 @3xl:px-6 py-3">
            <div className="grow min-w-0 flex flex-wrap items-baseline justify-between gap-x-4">
              <div className="min-w-0">
                <h2 className="inline text-lg font-bold">
                  <GroupTitle group={group} />
                </h2>
                <GroupNote group={group} />
              </div>
              <span className={cn('font-normal', mutedText)}>
                {rowCount === 0
                  ? `No ${noun}s yet`
                  : formatCount(rowCount, noun)}
              </span>
            </div>
            {rowCount > 0 ? (
              <button
                type="button"
                aria-expanded={open}
                aria-label={`${open ? 'Collapse' : 'Expand'} ${group.title}`}
                onClick={() => setToggled(!open)}
                className="shrink-0 cursor-pointer after:absolute after:inset-0"
              >
                <RoundedButtonDiv
                  icon={open ? faChevronUp : faChevronDown}
                  size="sm"
                  contrast
                />
              </button>
            ) : (
              // Keeps the counts aligned
              <div className="shrink-0 size-8" />
            )}
          </div>
        </th>
      </tr>
      {!open && rowCount > 0 && (
        <HiddenTitles>
          {rowTitles(group.rows, table)}
          {group.groups?.map((subgroup) => (
            <Fragment key={subgroup.key}>
              <GroupTitle group={subgroup} />
              {rowTitles(subgroup.rows, table)}
            </Fragment>
          ))}
        </HiddenTitles>
      )}
      {open && (
        <>
          <Rows rows={group.rows} {...table} />
          {group.groups?.map((subgroup) => (
            <Fragment key={subgroup.key}>
              <tr className={cn('block @3xl:table-row', border)}>
                <th
                  scope="rowgroup"
                  colSpan={colSpan}
                  className="block @3xl:table-cell px-4 @3xl:px-6 pt-5 pb-2 break-words"
                >
                  <h3 className="inline text-base font-bold">
                    <GroupTitle group={subgroup} />
                  </h3>
                  <GroupNote group={subgroup} />
                </th>
              </tr>
              <Rows rows={subgroup.rows} {...table} />
            </Fragment>
          ))}
        </>
      )}
    </tbody>
  );
};

/* Table rows under the titles of their groups, collapsed until opened. */
export const GroupedDataTable = <T,>({
  groups,
  ...props
}: GroupProps<T> & { groups: DataGroup<T>[] }) =>
  groups.length === 0 ? (
    <p className={mutedText}>Nothing here yet</p>
  ) : (
    <TableShell columns={props.columns}>
      {groups.map((group) => (
        <CollapsibleGroup key={group.key} group={group} {...props} />
      ))}
    </TableShell>
  );
