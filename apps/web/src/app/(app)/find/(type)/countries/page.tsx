import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindCountries from '@/components/feature/find/FindCountries';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  return <FindCountries q={parseFindQuery(await searchParams)} />;
};

export default Page;
