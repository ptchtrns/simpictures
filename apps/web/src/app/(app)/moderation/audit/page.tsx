import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import AuditLog from '@/components/feature/moderation/AuditLog';

export const metadata: Metadata = {
  title: 'Audit log',
};

export default async function Page() {
  const user = await getSessionUser();
  if (!sessionUserIsModerator(user)) {
    redirect('/auth/');
  }

  return <AuditLog />;
}
