import type { Metadata } from 'next';
import { parseOptionParam } from '@/lib/utils/catalogRequest';
import {
  type FindSearchParams,
  firstParam,
  parseFindQuery,
} from '@/lib/utils/findParams';
import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';
import FindDevelopers from '@/components/feature/find/FindDevelopers';

export const metadata: Metadata = { title: 'Find developers' };

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  const params = await searchParams;

  return (
    <FindDevelopers
      filters={{
        q: parseFindQuery(params),
        type: parseOptionParam(DEVELOPER_TYPES, firstParam(params.type)),
      }}
    />
  );
};

export default Page;
