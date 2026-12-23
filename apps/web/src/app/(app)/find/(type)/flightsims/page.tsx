import type { Metadata } from 'next';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindFlightsims from '@/components/feature/find/FindFlightsims';

export const metadata: Metadata = { title: 'Find flight simulators' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindFlightsims q={parseFindQuery(await searchParams)} />;
};

export default Page;
