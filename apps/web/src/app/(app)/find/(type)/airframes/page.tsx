import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirframes from '@/components/feature/find/FindAirframes';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAirframes q={parseFindQuery(await searchParams)} />;
};

export default Page;
