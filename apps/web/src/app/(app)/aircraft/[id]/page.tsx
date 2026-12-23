import { notFound, redirect } from 'next/navigation';
import { getAddonIdByLegacyAircraftId } from '@/services/data/data.service';

// Old aircraft IDs, e.g. in audit log entries, lead to the addon the
// aircraft was copied into.
const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [error, addonId] = await getAddonIdByLegacyAircraftId(id);
  if (error) notFound();

  redirect(`/addon/${addonId}`);
};

export default Page;
