import type { Metadata } from 'next';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindCountries from '@/components/feature/find/FindCountries';

export const metadata: Metadata = { title: 'Find countries' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindCountries q={parseFindQuery(await searchParams)} />;
};

export default Page;
