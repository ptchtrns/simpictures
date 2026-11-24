'use client';

import {
  EntryLink,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import type { getFlightsimIndex } from '@/services/data/data.service';
import { DataTable } from './DataTable';

export const FlightsimTable = ({
  flightsims,
}: {
  flightsims: Awaited<ReturnType<typeof getFlightsimIndex>>;
}) => (
  <DataTable
    rows={flightsims}
    rowKey={({ id }) => id}
    columns={[
      {
        label: 'Flight simulator',
        cell: ({ shortName, name }) => (
          <EntryLink href={`/flightsim/${shortName}`}>{name}</EntryLink>
        ),
      },
      {
        label: 'Developer',
        cell: ({ developerId, developerName }) => (
          <EntryLink href={`/developer/${developerId}`}>
            {developerName}
          </EntryLink>
        ),
      },
      {
        label: 'Addons',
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
