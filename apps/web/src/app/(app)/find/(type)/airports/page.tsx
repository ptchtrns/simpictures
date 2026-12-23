import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirports from '@/components/feature/find/FindAirports';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAirports q={parseFindQuery(await searchParams)} />;
};

export default Page;
