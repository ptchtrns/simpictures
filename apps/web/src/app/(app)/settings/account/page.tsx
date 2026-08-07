import { redirect } from 'next/navigation';
import ChangePassword from '@/components/feature/settings/account/ChangePassword';
import EmailDisplay from '@/components/feature/settings/account/EmailDisplay';
import Actions from '@/components/feature/settings/account/Actions';
import { getSessionUser } from '@/services/auth/getSessionUser';
import BlockElement from '@/components/common/BlockElement';
import Sessions from '@/components/feature/settings/account/Sessions';
import Connections from '@/components/feature/settings/account/Connections';
import { selectUserSharingAndEmail } from '@/db/queries/users';
import { selectUserConnections } from '@/db/queries/userConnections';

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');

  const [userData, connections] = await Promise.all([
    selectUserSharingAndEmail(user.id),
    selectUserConnections(user.id),
  ]);

  if (!userData) redirect('/auth/');

  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h1 className="text-xl font-bold">Account</h1>
      <EmailDisplay email={userData.email} />
      <ChangePassword />
      <Connections connections={connections} />
      <Sessions />
      <Actions />
    </BlockElement>
  );
};

export default Page;
