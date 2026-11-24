'use client';

import ListAirports from '@/components/feature/search/ListAirports';
import { useSearchParams } from 'next/navigation';

const FindAirports = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListAirports q={q} />;
};

export default FindAirports;
