'use client';

import CountryName from '@/components/feature/catalog/CountryName';
import { labelOf } from '@/components/feature/catalog/EntryBlocks';
import { AIRPORT_TYPES } from '@/schemas/catalog.schema';
import type { FoundAirport } from '@/db/queries/data';
import { EntryCard } from './EntryCard';
import ListEntries from './ListEntries';

/* Airport search results, larger ones first. */
const ListAirports = ({ q }: { q: string }) => (
  <ListEntries<FoundAirport>
    q={q}
    path="airports"
    emptyText="No airports found."
    entryKey={(airport) => airport.id}
  >
    {(airport) => (
      <EntryCard
        href={`/airport/${airport.code}`}
        title={airport.name}
        codes={[airport.iataCode, airport.code].filter(Boolean).join(' / ')}
        details={[
          airport.country && <CountryName code={airport.country} />,
          [
            airport.municipality,
            airport.type && labelOf(AIRPORT_TYPES, airport.type),
          ]
            .filter(Boolean)
            .join(', '),
        ]}
      />
    )}
  </ListEntries>
);

export default ListAirports;
