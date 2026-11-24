'use client';

import CountryName from '@/components/feature/catalog/CountryName';
import {
  EntryLink,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import type { CountryIndexRow } from '@/services/data/data.service';
import { DataTable } from './DataTable';

export const CountryTable = ({
  countries,
}: {
  countries: CountryIndexRow[];
}) => (
  <DataTable
    rows={countries}
    rowKey={({ code }) => code}
    columns={[
      {
        label: 'Country',
        cell: ({ code }) => (
          <EntryLink href={`/country/${code}`}>
            <CountryName code={code} />
          </EntryLink>
        ),
      },
      {
        label: 'Airlines',
        cell: ({ airlineCount }) => formatNumber(airlineCount),
        numeric: true,
      },
      {
        label: 'Airport addons',
        cell: ({ addonCount }) => formatNumber(addonCount),
        numeric: true,
      },
      {
        label: 'Pictures',
        cell: ({ pictureCount }) => formatNumber(pictureCount),
        numeric: true,
      },
    ]}
  />
);
