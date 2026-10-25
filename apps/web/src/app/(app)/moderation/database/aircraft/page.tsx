import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AircraftForm from '@/components/feature/moderation/database/AircraftForm';

export const metadata: Metadata = {
  title: 'Add an aircraft',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) {
    redirect('/auth/');
  }

  const [, flightsims] = await getFlightsimOptions();

  return <AircraftForm flightsims={flightsims ?? []} />;
};

export default Page;
