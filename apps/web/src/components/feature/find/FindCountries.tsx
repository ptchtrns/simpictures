'use client';

import ListCountries from '@/components/feature/search/ListCountries';
import { useSearchParams } from 'next/navigation';

const FindCountries = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListCountries q={q} />;
};

export default FindCountries;
