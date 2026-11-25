import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { pageParamSchema } from '@/schemas/dataPage.schema';
import { getAddonIndexByAircraftType } from '@/services/data/data.service';
import { AddonTable } from '@/components/feature/data/AddonTables';

export const metadata: Metadata = {
  title: 'Addons by aircraft',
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
  const data = await getAddonIndexByAircraftType(pageParamSchema.parse(page));

  return <AddonTable data={data} />;
};

export default Page;
