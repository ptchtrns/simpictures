import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAircraftTypes from '@/components/feature/find/FindAircraftTypes';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindAircraftTypes q={parseFindQuery(await searchParams)} />;
};

export default Page;
