import { redirect } from 'next/navigation';
import InitialForm from '@/components/feature/auth/InitialForm';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { getIntegration } from '@/lib/config';

const Page = async () => {
  const user = await getSessionUser();

  if (user) {
    redirect('/member');
  }

  const [googleError] = getIntegration('google');

  return <InitialForm googleEnabled={!googleError} />;
};

export default Page;
