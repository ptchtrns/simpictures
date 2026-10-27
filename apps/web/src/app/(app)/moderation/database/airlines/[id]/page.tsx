import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getAirlineDetails } from '@/services/data/data.service';
import AirlineForm from '@/components/feature/moderation/database/AirlineForm';

export const metadata: Metadata = {
  title: 'Edit airline',
};

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) {
    redirect('/auth/');
  }

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const [error, airline] = await getAirlineDetails(id);
  if (error) notFound();

  return <AirlineForm airline={airline} />;
};

export default Page;
