import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import GdprExportForm from '@/components/feature/moderation/GdprExportForm';

export const metadata: Metadata = {
  title: 'GDPR export',
};

export default async function Page() {
  const user = await getSessionUser();
  if (!sessionUserIsAdmin(user)) {
    redirect('/auth/');
  }

  return <GdprExportForm />;
}
