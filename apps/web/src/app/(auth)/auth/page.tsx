import { redirect } from 'next/navigation';
import InitialForm from './InitialForm';
import { getSessionUser } from '@/services/auth/getSessionUser';

export default async function Page() {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <InitialForm />;
}
