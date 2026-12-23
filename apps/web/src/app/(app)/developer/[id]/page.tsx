import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonPictureSummary,
  getDeveloperAddonRows,
  getDeveloperDetails,
} from '@/services/data/data.service';
import Developer from '@/components/feature/developer/Developer';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) return { title: 'Developer not found' };

  const [error, developer] = await getDeveloperDetails(id);
  return { title: error ? 'Developer not found' : developer.name };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [error, developer] = await getDeveloperDetails(id);
  if (error) notFound();

  const [summary, addons] = await Promise.all([
    getAddonPictureSummary(developer.addons.map((addon) => addon.id)),
    getDeveloperAddonRows(developer.addons),
  ]);

  return <Developer developer={developer} addons={addons} summary={summary} />;
};

export default Page;
