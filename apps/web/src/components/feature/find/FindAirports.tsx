import CountryName from '@/components/feature/catalog/CountryName';
import { EntryCard } from '@/components/feature/search/EntryCard';
import { labelOf } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { AIRPORT_TYPES } from '@/schemas/catalog.schema';
import { findAirports } from '@/services/data/data.service';
import FindResults from './FindResults';

const FindAirports = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="airports"
    load={() => findAirports(q, FIND_LIMIT)}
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
  </FindResults>
);

export default FindAirports;
