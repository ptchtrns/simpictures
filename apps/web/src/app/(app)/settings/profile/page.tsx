/**
 * This is the page for general settings
 */

import { redirect } from 'next/navigation';

import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import { getUserData } from '@/app/api/v1/member/getUserData';
import BlockElement from '@/components/common/BlockElement';
import ProfileForm from '@/components/feature/settings/profile/ProfileForm';

export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');
  const userObject = await getUserData({ id: user.id });
  if (!userObject) redirect('/auth/');

  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h2 className="text-xl font-bold">Profile</h2>
      <ProfileForm userObject={userObject} />
    </BlockElement>
  );
}
