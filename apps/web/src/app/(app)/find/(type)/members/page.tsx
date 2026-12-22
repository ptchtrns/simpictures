import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindMembers from '@/components/feature/find/FindMembers';

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => <FindMembers q={parseFindQuery(await searchParams)} />;

export default Page;
