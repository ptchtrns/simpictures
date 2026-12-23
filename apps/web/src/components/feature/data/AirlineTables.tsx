'use client';

import CountryLink from '@/components/feature/catalog/CountryLink';
import {
  EntryLink,
  formatNumber,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import type { AirlineIndexRow } from '@/db/queries/data';
import { AIRLINE_TYPES } from '@/schemas/catalog.schema';
import type { DataGroup } from '@/services/data/data.service';
import { type DataColumn, DataTable, GroupedDataTable } from './DataTable';

type Column = DataColumn<AirlineIndexRow>;

const name: Column = {
  label: 'Airline',
  cell: ({ id, name, ceasedYear }) => (
    <>
      <EntryLink href={`/airline/${id}`}>{name}</EntryLink>
      {ceasedYear && (
        <span className={`font-normal ${mutedText}`}>
          {' '}
          (ceased in {ceasedYear})
        </span>
      )}
    </>
  ),
};

const iata: Column = {
  label: 'IATA',
  cell: ({ iataCodes }) => iataCodes.join(', '),
};

const icao: Column = {
  label: 'ICAO',
  cell: ({ designators }) => designators.map(({ icao }) => icao).join(', '),
};

const callsign: Column = {
  label: 'Callsign',
  cell: ({ designators }) =>
    designators.flatMap(({ callsign }) => callsign ?? []).join(', '),
};

const type: Column = {
  label: 'Type',
  cell: ({ type }) => type && labelOf(AIRLINE_TYPES, type),
};

const country: Column = {
  label: 'Country',
  cell: ({ country }) => country && <CountryLink code={country} />,
};

const pictures: Column = {
  label: 'Pictures',
  cell: ({ pictureCount }) => formatNumber(pictureCount),
  numeric: true,
};

// The country is known from the context.
const countryAirlineColumns = [name, iata, icao, callsign, type, pictures];

/* Airlines of a country. */
export const EntryAirlineTable = ({
  airlines,
  maxRows,
}: {
  airlines: AirlineIndexRow[];
  maxRows?: number;
}) => (
  <DataTable
    title="Airlines"
    noun="airline"
    rows={airlines}
    maxRows={maxRows}
    rowKey={({ id }) => id}
    columns={countryAirlineColumns}
  />
);

const AirlineGroups = ({
  groups,
  columns,
}: {
  groups: DataGroup<AirlineIndexRow>[];
  columns: Column[];
}) => (
  <GroupedDataTable
    groups={groups}
    noun="airline"
    rowKey={({ id }) => id}
    columns={columns}
  />
);

export const AirlineTable = ({
  groups,
}: {
  groups: DataGroup<AirlineIndexRow>[];
}) => (
  <AirlineGroups
    groups={groups}
    columns={[name, iata, icao, callsign, type, country, pictures]}
  />
);

export const CountryAirlineTable = ({
  groups,
}: {
  groups: DataGroup<AirlineIndexRow>[];
}) => <AirlineGroups groups={groups} columns={countryAirlineColumns} />;
