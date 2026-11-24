'use client';

import ListFlightsims from '@/components/feature/search/ListFlightsims';
import { useSearchParams } from 'next/navigation';

const FindFlightsims = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListFlightsims q={q} />;
};

export default FindFlightsims;
