import { redirect } from 'next/navigation';
import ChangePassword from '@/components/feature/settings/account/ChangePassword';
import EmailDisplay from '@/components/feature/settings/account/EmailDisplay';
import Actions from '@/components/feature/settings/account/Actions';
import { getSessionUser } from '@/services/auth/getSessionUser';
import BlockElement from '@/components/common/BlockElement';
import Sessions from '@/components/feature/settings/account/Sessions';
import Connections from '@/components/feature/settings/account/Connections';
import SetPassword from '@/components/feature/settings/account/SetPassword';
import TwoFactor from '@/components/feature/settings/account/TwoFactor';
import {
  selectUserPasswordById,
  selectUserSharingAndEmail,
} from '@/db/queries/users';
import { selectUserConnections } from '@/db/queries/userConnections';
import {
  selectPasskeysForUser,
  selectRecoveryCodeCount,
} from '@/db/queries/twoFactor';

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');

  const [userData, connections, password, passkeys, recoveryCodeCount] =
    await Promise.all([
      selectUserSharingAndEmail(user.id),
      selectUserConnections(user.id),
      selectUserPasswordById(user.id),
      selectPasskeysForUser(user.id),
      selectRecoveryCodeCount(user.id),
    ]);
  // Google sign-ups have an empty password until they set one
  const hasPassword = Boolean(password);

  if (!userData) redirect('/auth/');

  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h1 className="text-xl font-bold">Account</h1>
      <EmailDisplay email={userData.email} />
      {hasPassword ? (
        <ChangePassword />
      ) : (
        <SetPassword email={userData.email} />
      )}
      <TwoFactor
        passkeys={passkeys}
        recoveryCodeCount={recoveryCodeCount}
        hasPassword={hasPassword}
      />
      <Connections connections={connections} />
      <Sessions />
      <Actions />
    </BlockElement>
  );
};

export default Page;
