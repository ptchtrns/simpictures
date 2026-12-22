import CountryName from '@/components/feature/catalog/CountryName';
import { EntryCard } from '@/components/feature/search/EntryCard';
import { labelOf } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { AIRLINE_TYPES } from '@/schemas/catalog.schema';
import { findAirlines } from '@/services/moderation/catalog.service';
import FindResults from './FindResults';

const FindAirlines = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="airlines"
    load={() => findAirlines(q, FIND_LIMIT)}
    entryKey={(airline) => airline.id}
  >
    {(airline) => (
      <EntryCard
        href={`/airline/${airline.id}`}
        title={airline.name}
        // IATA codes first, then ICAO, e.g. "BA / BAW / SHT"
        codes={[
          ...airline.iataCodes,
          ...airline.designators.map(({ icao }) => icao),
        ].join(' / ')}
        details={[
          airline.country && <CountryName code={airline.country} />,
          [
            airline.type && labelOf(AIRLINE_TYPES, airline.type),
            airline.ceasedYear && `Ceased in ${airline.ceasedYear}`,
          ]
            .filter(Boolean)
            .join(', '),
        ]}
      />
    )}
  </FindResults>
);

export default FindAirlines;
