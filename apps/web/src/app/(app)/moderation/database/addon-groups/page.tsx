import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AddonGroupForm from '@/components/feature/moderation/database/AddonGroupForm';

export const metadata: Metadata = {
  title: 'Add an addon group',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) {
    redirect('/auth/');
  }

  const [, flightsims] = await getFlightsimOptions();

  return <AddonGroupForm flightsims={flightsims ?? []} />;
};

export default Page;
