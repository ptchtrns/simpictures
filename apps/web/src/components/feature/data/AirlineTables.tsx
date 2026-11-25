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
import type { DataPage } from '@/lib/utils/dataPage';
import { type DataColumn, GroupedDataTable } from './DataTable';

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

const AirlineGroups = ({
  data,
  columns,
}: {
  data: DataPage<AirlineIndexRow>;
  columns: Column[];
}) => (
  <GroupedDataTable
    data={data}
    noun="airline"
    rowKey={({ id }) => id}
    columns={columns}
  />
);

export const AirlineTable = ({ data }: { data: DataPage<AirlineIndexRow> }) => (
  <AirlineGroups
    data={data}
    columns={[name, iata, icao, callsign, type, country, pictures]}
  />
);

export const CountryAirlineTable = ({
  data,
}: {
  data: DataPage<AirlineIndexRow>;
}) => (
  <AirlineGroups
    data={data}
    columns={[name, iata, icao, callsign, type, pictures]}
  />
);
