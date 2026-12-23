import type { Metadata } from 'next';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirports from '@/components/feature/find/FindAirports';

export const metadata: Metadata = { title: 'Find airports' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAirports q={parseFindQuery(await searchParams)} />;
};

export default Page;
