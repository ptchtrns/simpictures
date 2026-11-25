'use client';

import {
  EntryLink,
  ExternalLink,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import { ADDON_LINK_KINDS } from '@/schemas/catalog.schema';
import type { AddonDetails } from '@/db/queries/data';
import { DataTable } from './DataTable';

/* Links of an addon or group by kind, with the simulator they are for. */
export const AddonLinkTable = ({ links }: { links: AddonDetails['links'] }) => (
  <DataTable
    title="Links"
    rows={ADDON_LINK_KINDS.flatMap(({ value }) =>
      links.filter(({ kind }) => kind === value),
    )}
    rowKey={(_, index) => index}
    columns={[
      {
        label: 'Link',
        cell: ({ url }) =>
          url ? <ExternalLink url={url} /> : 'In-sim marketplace',
      },
      { label: 'Type', cell: ({ kind }) => labelOf(ADDON_LINK_KINDS, kind) },
      {
        label: 'Flight simulator',
        cell: ({ flightsimName, flightsimShortName }) =>
          flightsimName && (
            <EntryLink href={`/flightsim/${flightsimShortName}`}>
              {flightsimName}
            </EntryLink>
          ),
      },
    ]}
  />
);
