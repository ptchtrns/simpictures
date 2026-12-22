import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { type FindSearchParams, parseFindQuery } from '@/lib/utils/findParams';
import FindAirports from '@/components/feature/find/FindAirports';

// Database managers only for now.
const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  return <FindAirports q={parseFindQuery(await searchParams)} />;
};

export default Page;
