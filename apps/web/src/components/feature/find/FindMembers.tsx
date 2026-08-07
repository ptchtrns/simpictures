'use client';

import ListUsers from '@/components/feature/search/ListUsers';
import { useSearchParams } from 'next/navigation';

const FindMembers = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';

  return <ListUsers q={q} />;
};

export default FindMembers;
