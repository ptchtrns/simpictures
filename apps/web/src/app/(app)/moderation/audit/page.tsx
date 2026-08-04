import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import AuditLog from '@/components/feature/moderation/AuditLog';

export const metadata: Metadata = {
  title: 'Audit log',
};

const Page = async () => {
  const user = await getSessionUser();
  if (!sessionUserIsAdmin(user)) {
    redirect('/auth/');
  }

  return <AuditLog />;
};

export default Page;
