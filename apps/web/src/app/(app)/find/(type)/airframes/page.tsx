import type { Metadata } from 'next';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirframes from '@/components/feature/find/FindAirframes';

export const metadata: Metadata = { title: 'Find airframes' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAirframes q={parseFindQuery(await searchParams)} />;
};

export default Page;
