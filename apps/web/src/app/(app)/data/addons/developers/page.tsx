import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { pageParamSchema } from '@/schemas/dataPage.schema';
import { getAddonIndexByDeveloper } from '@/services/data/data.service';
import { DeveloperAddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by developer',
};

// Database managers only for now, others get a 404
const Page = async ({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const { page } = await searchParams;
  const data = await getAddonIndexByDeveloper(pageParamSchema.parse(page));

  return <DeveloperAddonTable data={data} />;
};

export default Page;
