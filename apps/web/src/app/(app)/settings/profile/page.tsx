/**
 * This is the page for general settings
 */

import { redirect } from 'next/navigation';

import { getSessionUser } from '@/services/auth/getSessionUser';
import { getUserData } from '@/app/api/v1/member/getUserData';
import BlockElement from '@/components/common/BlockElement';
import ProfileForm from '@/components/feature/settings/profile/ProfileForm';

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');
  const userObject = await getUserData({ id: user.id });
  if (!userObject) redirect('/auth/');

  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h1 className="text-xl font-bold">Profile</h1>
      <ProfileForm userObject={userObject} />
    </BlockElement>
  );
};

export default Page;
