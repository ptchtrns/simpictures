'use client';

import ListAirlines from '@/components/feature/search/ListAirlines';
import { useSearchParams } from 'next/navigation';

const FindAirlines = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListAirlines q={q} />;
};

export default FindAirlines;
