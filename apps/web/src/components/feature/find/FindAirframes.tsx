'use client';

import ListAirframes from '@/components/feature/search/ListAirframes';
import { useSearchParams } from 'next/navigation';

const FindAirframes = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListAirframes q={q} />;
};

export default FindAirframes;
