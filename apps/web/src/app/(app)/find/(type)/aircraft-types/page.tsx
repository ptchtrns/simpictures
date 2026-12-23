import type { Metadata } from 'next';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAircraftTypes from '@/components/feature/find/FindAircraftTypes';

export const metadata: Metadata = { title: 'Find aircraft types' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAircraftTypes q={parseFindQuery(await searchParams)} />;
};

export default Page;
