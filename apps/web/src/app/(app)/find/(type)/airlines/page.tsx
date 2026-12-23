import type { Metadata } from 'next';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirlines from '@/components/feature/find/FindAirlines';

export const metadata: Metadata = { title: 'Find airlines' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAirlines q={parseFindQuery(await searchParams)} />;
};

export default Page;
