'use client';

import { formatCount } from '@/components/feature/catalog/EntryBlocks';
import type { FoundFlightsim } from '@/db/queries/data';
import { EntryCard } from './EntryCard';
import ListEntries from './ListEntries';

/* Flight simulator search results, most pictured first. */
const ListFlightsims = ({ q }: { q: string }) => (
  <ListEntries<FoundFlightsim>
    q={q}
    path="flightsims"
    emptyText="No flight simulators found."
    entryKey={(flightsim) => flightsim.id}
  >
    {(flightsim) => (
      <EntryCard
        href={`/flightsim/${flightsim.shortName}`}
        title={flightsim.name}
        details={[
          flightsim.developerName,
          formatCount(flightsim.pictureCount, 'picture'),
        ]}
      />
    )}
  </ListEntries>
);

export default ListFlightsims;
