import CountryName from '@/components/feature/catalog/CountryName';
import { EntryCard } from '@/components/feature/search/EntryCard';
import { formatCount } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { findCountriesWithAirlines } from '@/services/data/data.service';
import FindResults from './FindResults';

const FindCountries = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="countries"
    load={() => findCountriesWithAirlines(q, FIND_LIMIT)}
    entryKey={(country) => country.code}
  >
    {(country) => (
      <EntryCard
        href={`/country/${country.code}`}
        title={<CountryName code={country.code} />}
        codes={country.code}
        details={[formatCount(country.airlineCount, 'airline')]}
      />
    )}
  </FindResults>
);

export default FindCountries;
