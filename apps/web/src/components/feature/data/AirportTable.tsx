'use client';

import { EntryLink } from '@/components/feature/catalog/EntryBlocks';
import { type DataColumn, DataTable } from './DataTable';

type AirportRow = {
  id: number;
  code: string;
  name: string;
  municipality: string | null;
};

/* Airports of an entry, with the columns that tell about each of them. */
export const EntryAirportTable = <T extends AirportRow>({
  title,
  airports,
  maxRows,
  columns,
}: {
  title: string;
  airports: T[];
  maxRows?: number;
  columns: DataColumn<T>[];
}) => (
  <DataTable
    title={title}
    noun="airport"
    rows={airports}
    maxRows={maxRows}
    rowKey={({ id }) => id}
    columns={[
      {
        label: 'Airport',
        cell: ({ code, name }) => (
          <EntryLink href={`/airport/${code}`}>{name}</EntryLink>
        ),
      },
      {
        label: 'Code',
        cell: ({ code }) => <span className="font-semibold">{code}</span>,
      },
      { label: 'City', cell: ({ municipality }) => municipality },
      ...columns,
    ]}
  />
);
