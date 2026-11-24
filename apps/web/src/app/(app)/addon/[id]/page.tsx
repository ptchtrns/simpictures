import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  getAddonDetails,
  getAddonPictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Addon from '@/components/feature/addon/Addon';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    return { title: 'Addon not found' };

  const [error, addon] = await getAddonDetails(id);
  return { title: error ? 'Addon not found' : addon.displayName };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    notFound();

  const [[error, addon], summary, [, flightsims]] = await Promise.all([
    getAddonDetails(id),
    getAddonPictureSummary([id]),
    getFlightsimOptions(),
  ]);
  if (error) notFound();

  return (
    <Addon addon={addon} summary={summary} flightsims={flightsims ?? []} />
  );
};

export default Page;
