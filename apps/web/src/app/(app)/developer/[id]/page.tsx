import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
  getAddonPictureSummary,
  getDeveloperDetails,
} from '@/services/data/data.service';
import Developer from '@/components/feature/developer/Developer';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    return { title: 'Developer not found' };

  const [error, developer] = await getDeveloperDetails(id);
  return { title: error ? 'Developer not found' : developer.name };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    notFound();

  const [error, developer] = await getDeveloperDetails(id);
  if (error) notFound();

  const summary = await getAddonPictureSummary(
    developer.addons.map((addon) => addon.id),
  );

  return <Developer developer={developer} summary={summary} />;
};

export default Page;
