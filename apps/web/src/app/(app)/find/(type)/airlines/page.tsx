import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirlines from '@/components/feature/find/FindAirlines';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAirlines q={parseFindQuery(await searchParams)} />;
};

export default Page;
