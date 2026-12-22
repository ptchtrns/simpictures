import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirlines from '@/components/feature/find/FindAirlines';

// Database managers only for now.
const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  return <FindAirlines q={parseFindQuery(await searchParams)} />;
};

export default Page;
