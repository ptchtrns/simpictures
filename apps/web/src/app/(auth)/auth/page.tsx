import { redirect } from 'next/navigation';
import InitialForm from '@/components/feature/auth/InitialForm';
import { getSessionUser } from '@/services/auth/getSessionUser';

const Page = async () => {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  return <InitialForm />;
};

export default Page;
