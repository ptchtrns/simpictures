'use client';

import {
  CommaList,
  EntryLink,
  labelOf,
  linkHost,
  OpenLinkButton,
} from '@/components/feature/catalog/EntryBlocks';
import { ADDON_LINK_KINDS } from '@/schemas/catalog.schema';
import type { AddonDetails } from '@/db/queries/data';
import { DataTable } from './DataTable';

type Link = AddonDetails['links'][number];

type LinkRow = Pick<Link, 'kind' | 'url'> & {
  flightsims: { name: string; shortName: string }[];
};

// One row per link with all the sims it is for, in the order of the kinds.
// Links without a URL are the in-sim marketplaces.
const linkRows = (links: Link[]) => {
  const rows = new Map<string, LinkRow>();
  for (const { value } of ADDON_LINK_KINDS) {
    for (const link of links) {
      if (link.kind !== value) continue;
      const key = `${link.kind}-${link.url ?? ''}`;
      const row = rows.get(key) ?? {
        kind: link.kind,
        url: link.url,
        flightsims: [],
      };
      rows.set(key, row);
      if (link.flightsimName && link.flightsimShortName) {
        row.flightsims.push({
          name: link.flightsimName,
          shortName: link.flightsimShortName,
        });
      }
    }
  }
  return [...rows.values()];
};

/* Links of an addon or group with the sims they are for, opened by a button. */
export const AddonLinkTable = ({ links }: { links: AddonDetails['links'] }) => (
  <DataTable
    title="Links"
    compact
    rows={linkRows(links)}
    rowKey={({ kind, url }) => `${kind}-${url ?? ''}`}
    columns={[
      {
        label: 'Link',
        cell: ({ url }) => (url ? linkHost(url) : 'In-sim marketplace'),
      },
      // Most links are stores, so only the other kinds are named
      {
        label: 'Type',
        cell: ({ kind }) =>
          kind === 'store' ? null : labelOf(ADDON_LINK_KINDS, kind),
      },
      {
        label: 'Flight simulators',
        cell: ({ flightsims }) =>
          flightsims.length > 0 ? (
            <CommaList items={flightsims} itemKey={(sim) => sim.shortName}>
              {({ name, shortName }) => (
                <EntryLink href={`/flightsim/${shortName}`}>{name}</EntryLink>
              )}
            </CommaList>
          ) : null,
      },
      {
        label: 'Open',
        action: true,
        cell: ({ url }) => (url ? <OpenLinkButton url={url} /> : null),
      },
    ]}
  />
);
