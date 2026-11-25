'use client';

import { Fragment, type Key, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

import BlockElement from '@/components/common/BlockElement';
import Pagination from '@/components/common/Pagination';
import CountryLink from '@/components/feature/catalog/CountryLink';
import {
  EntryLink,
  formatCount,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';
import type { DataPage } from '@/lib/utils/dataPage';

export type DataColumn<T> = {
  label: string;
  // Null for a blank cell, left out in a narrow table
  cell: (row: T) => ReactNode;
  // Aligned right
  numeric?: boolean;
};

type TableProps<T> = {
  // The first one is the entry itself
  columns: DataColumn<T>[];
  rowKey: (row: T) => Key;
};

// Left out under the last row, as the card has its own.
const border =
  'border-b border-sp-gray-200 dark:border-sp-gray-600 group-last/body:last:border-b-0';

/* Card with the column titles. Rows turn into stacked blocks in narrow ones. */
const TableShell = ({
  columns,
  children,
}: {
  columns: { label: string; numeric?: boolean }[];
  children: ReactNode;
}) => (
  <BlockElement className="@container overflow-x-auto">
    <table className="block @3xl:table w-full border-collapse text-left">
      <thead className="hidden @3xl:table-header-group">
        <tr className={border}>
          {columns.map(({ label, numeric }) => (
            <th
              key={label}
              scope="col"
              className={cn(
                'px-3 py-3 first:pl-6 last:pr-6 font-normal whitespace-nowrap',
                mutedText,
                numeric && 'text-right',
              )}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      {children}
    </table>
  </BlockElement>
);

const Rows = <T,>({
  rows,
  columns: [title, ...columns],
  rowKey,
}: TableProps<T> & { rows: T[] }) =>
  rows.map((row) => (
    <tr
      key={rowKey(row)}
      className={cn(
        'flex flex-wrap gap-x-4 px-4 py-3 @3xl:table-row @3xl:p-0 hover:bg-sp-gray-100 dark:hover:bg-sp-gray-800',
        border,
      )}
    >
      <th
        scope="row"
        className="w-full @3xl:w-auto @3xl:px-3 @3xl:py-2.5 @3xl:pl-6 font-semibold break-words @3xl:align-top"
      >
        {title.cell(row)}
      </th>
      {columns.map(({ label, cell, numeric }) => {
        const content = cell(row);
        const blank = content === null || content === '';
        return (
          <td
            key={label}
            className={cn(
              '@3xl:table-cell @3xl:px-3 @3xl:py-2.5 @3xl:last:pr-6 @3xl:align-top',
              blank && 'hidden',
              numeric && '@3xl:text-right tabular-nums',
            )}
          >
            {!blank && (
              <>
                <span className={cn('@3xl:hidden', mutedText)}>{label}: </span>
                {content}
              </>
            )}
          </td>
        );
      })}
    </tr>
  ));

type Group = DataPage<unknown>['groups'][number];

/* Title of a group, linked to the page of its entry. */
const GroupTitle = ({
  group: { title, countryCode, href },
}: {
  group: Group;
}) => {
  if (countryCode) return <CountryLink code={countryCode} />;
  return href ? <EntryLink href={href}>{title}</EntryLink> : title;
};

const GroupNote = ({ group: { note, continued } }: { group: Group }) => {
  const text = [note, continued && 'continued'].filter(Boolean).join(', ');
  return (
    text && <span className={cn('ml-3 font-normal', mutedText)}>{text}</span>
  );
};

/* One page of table rows under the titles of their groups and subgroups. */
export const GroupedDataTable = <T,>({
  data: { page, pageCount, groups },
  noun,
  ...table
}: TableProps<T> & {
  data: DataPage<T>;
  // Singular name of an entry, e.g. "addon"
  noun: string;
}) => {
  const pathname = usePathname();

  if (groups.length === 0) return <p className={mutedText}>Nothing here yet</p>;

  return (
    <>
      <TableShell columns={table.columns}>
        {groups.map((group) => (
          <tbody
            key={group.key}
            className="group/body block @3xl:table-row-group"
          >
            <tr
              className={cn(
                'block @3xl:table-row bg-sp-gray-100 dark:bg-sp-gray-800',
                border,
              )}
            >
              <th
                scope="rowgroup"
                colSpan={table.columns.length}
                className="block @3xl:table-cell px-4 @3xl:px-6 py-3 break-words"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <div>
                    <h2 className="inline text-lg font-bold">
                      <GroupTitle group={group} />
                    </h2>
                    <GroupNote group={group} />
                  </div>
                  <span className={cn('font-normal', mutedText)}>
                    {group.rowCount === 0
                      ? `No ${noun}s yet`
                      : formatCount(group.rowCount, noun)}
                  </span>
                </div>
              </th>
            </tr>
            <Rows rows={group.rows} {...table} />
            {group.groups.map((subgroup) => (
              <Fragment key={subgroup.key}>
                <tr className={cn('block @3xl:table-row', border)}>
                  <th
                    scope="rowgroup"
                    colSpan={table.columns.length}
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
          </tbody>
        ))}
      </TableShell>
      <Pagination
        page={page}
        pageCount={pageCount}
        hrefOf={(target) =>
          target === 1 ? pathname : `${pathname}?page=${target}`
        }
      />
    </>
  );
};
