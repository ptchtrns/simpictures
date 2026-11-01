import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import FindAddons from '@/components/feature/find/FindAddons';

// Database managers only for now.
const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const [, flightsims] = await getFlightsimOptions();

  return <FindAddons flightsims={flightsims ?? []} />;
};

export default Page;
