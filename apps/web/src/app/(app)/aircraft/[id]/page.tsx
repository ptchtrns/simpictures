import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getAddonIdByLegacyAircraftId } from '@/services/data/data.service';

// Old aircraft IDs, e.g. in audit log entries, lead to the addon the
// aircraft was copied into. Database managers only, like the addon page.
const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user) || !Number.isSafeInteger(id))
    notFound();

  const [error, addonId] = await getAddonIdByLegacyAircraftId(id);
  if (error) notFound();

  redirect(`/addon/${addonId}`);
};

export default Page;
