import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { parseOptionParam } from '@/lib/utils/catalogRequest';
import {
  type FindSearchParams,
  firstParam,
  parseFindQuery,
} from '@/lib/utils/findParams';
import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';
import FindDevelopers from '@/components/feature/find/FindDevelopers';

// Database managers only for now.
const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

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
