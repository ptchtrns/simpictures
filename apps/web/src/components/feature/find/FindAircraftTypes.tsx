'use client';

import ListAircraftTypes from '@/components/feature/search/ListAircraftTypes';
import { useSearchParams } from 'next/navigation';

const FindAircraftTypes = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListAircraftTypes q={q} />;
};

export default FindAircraftTypes;
