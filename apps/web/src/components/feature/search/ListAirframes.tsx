'use client';

import { formatCount } from '@/components/feature/catalog/EntryBlocks';
import type { FoundAirframe } from '@/db/queries/data';
import { EntryCard } from './EntryCard';
import ListEntries from './ListEntries';

/* Airframe search results, by registration. */
const ListAirframes = ({ q }: { q: string }) => (
  <ListEntries<FoundAirframe>
    q={q}
    path="airframes"
    emptyText="No airframes found."
    entryKey={(airframe) => airframe.key}
  >
    {(airframe) => (
      <EntryCard
        href={`/airframe/${airframe.key}`}
        title={airframe.registration}
        details={[
          [...airframe.designators, ...airframe.airlines].join(', '),
          formatCount(airframe.pictureCount, 'picture'),
        ]}
      />
    )}
  </ListEntries>
);

export default ListAirframes;
