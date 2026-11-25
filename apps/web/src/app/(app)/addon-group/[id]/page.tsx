import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  getAddonGroupDetails,
  getAddonPictureSummary,
  getAddonRows,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AddonGroup from '@/components/feature/addonGroup/AddonGroup';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    return { title: 'Group not found' };

  const [error, group] = await getAddonGroupDetails(id);
  return { title: error ? 'Group not found' : group.name };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    notFound();

  const [[error, group], [, flightsims]] = await Promise.all([
    getAddonGroupDetails(id),
    getFlightsimOptions(),
  ]);
  if (error) notFound();

  const addonIds = group.addons.map((addon) => addon.id);
  const [summary, addons] = await Promise.all([
    getAddonPictureSummary(addonIds),
    getAddonRows(addonIds),
  ]);

  return (
    <AddonGroup
      group={group}
      addons={addons}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
