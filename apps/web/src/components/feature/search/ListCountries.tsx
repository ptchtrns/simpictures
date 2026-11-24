'use client';

import CountryName from '@/components/feature/catalog/CountryName';
import { formatCount } from '@/components/feature/catalog/EntryBlocks';
import type { FoundCountry } from '@/services/data/data.service';
import { EntryCard } from './EntryCard';
import ListEntries from './ListEntries';

/* Country search results. */
const ListCountries = ({ q }: { q: string }) => (
  <ListEntries<FoundCountry>
    q={q}
    path="countries"
    emptyText="No countries found."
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
  </ListEntries>
);

export default ListCountries;
