import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AddonForm from '@/components/feature/moderation/database/AddonForm';

export const metadata: Metadata = {
  title: 'Add an addon',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) {
    redirect('/auth/');
  }

  const [, flightsims] = await getFlightsimOptions();

  return <AddonForm flightsims={flightsims ?? []} />;
};

export default Page;
