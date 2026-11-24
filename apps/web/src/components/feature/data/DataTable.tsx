'use client';

import { Fragment, type Key, type ReactNode } from 'react';

import BlockElement from '@/components/common/BlockElement';
import {
  EntryLink,
  formatCount,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';
import type { DataGroup } from '@/services/data/data.service';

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

const GroupTitle = ({ title, href }: { title: string; href?: string }) =>
  href ? <EntryLink href={href}>{title}</EntryLink> : title;

const Note = ({ children }: { children?: ReactNode }) =>
  children ? (
    <span className={cn('ml-3 font-normal', mutedText)}>{children}</span>
  ) : null;

const Empty = () => <p className={mutedText}>Nothing here yet</p>;

/* Entries as table rows. */
export const DataTable = <T,>({
  rows,
  ...table
}: TableProps<T> & { rows: T[] }) =>
  rows.length === 0 ? (
    <Empty />
  ) : (
    <TableShell columns={table.columns}>
      <tbody className="group/body block @3xl:table-row-group">
        <Rows rows={rows} {...table} />
      </tbody>
    </TableShell>
  );

const countRows = <T,>({ rows, groups = [] }: DataGroup<T>): number =>
  rows.length + groups.reduce((total, group) => total + countRows(group), 0);

/* Table rows under the titles of their groups and subgroups. */
export const GroupedDataTable = <T,>({
  groups,
  noun,
  ...table
}: TableProps<T> & {
  groups: DataGroup<T>[];
  // Singular name of an entry, e.g. "addon"
  noun: string;
}) =>
  groups.length === 0 ? (
    <Empty />
  ) : (
    <TableShell columns={table.columns}>
      {groups.map((group) => {
        const rowCount = countRows(group);
        return (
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
                      <GroupTitle title={group.title} href={group.href} />
                    </h2>
                    <Note>{group.note}</Note>
                  </div>
                  <span className={cn('font-normal', mutedText)}>
                    {rowCount === 0
                      ? `No ${noun}s yet`
                      : formatCount(rowCount, noun)}
                  </span>
                </div>
              </th>
            </tr>
            <Rows rows={group.rows} {...table} />
            {group.groups?.map((subgroup) => (
              <Fragment key={subgroup.key}>
                <tr className={cn('block @3xl:table-row', border)}>
                  <th
                    scope="rowgroup"
                    colSpan={table.columns.length}
                    className="block @3xl:table-cell px-4 @3xl:px-6 pt-5 pb-2 break-words"
                  >
                    <h3 className="inline text-base font-bold">
                      <GroupTitle title={subgroup.title} href={subgroup.href} />
                    </h3>
                    <Note>{subgroup.note}</Note>
                  </th>
                </tr>
                <Rows rows={subgroup.rows} {...table} />
              </Fragment>
            ))}
          </tbody>
        );
      })}
    </TableShell>
  );
