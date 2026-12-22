import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindFlightsims from '@/components/feature/find/FindFlightsims';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindFlightsims q={parseFindQuery(await searchParams)} />;
};

export default Page;
