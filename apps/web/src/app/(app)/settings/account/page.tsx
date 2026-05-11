import { redirect } from 'next/navigation';
import ChangePassword from '@/components/feature/settings/account/ChangePassword';
import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import Actions from '@/components/feature/settings/account/Actions';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import pool from '@/lib/db/pool';
import BlockElement from '@/components/common/BlockElement';
import Sessions from '@/components/feature/settings/account/Sessions';
import FormGroup from '@/components/common/FormGroup';
import Connections from '@/components/feature/settings/account/Connections';
import { UserConnection } from '@/app/types/data/userConnection';

export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect('/auth/');

  const [userData, connectionsResult] = await Promise.all([
    pool.query(`SELECT sharing, email FROM users WHERE id = $1`, [user.id]),
    pool.query(
      `SELECT provider, provider_user_id, username, created_at FROM user_connections WHERE user_id = $1`,
      [user.id],
    ),
  ]);

  if (!userData.rows[0]) redirect('/auth/');

  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h2 className="text-xl font-bold">Account</h2>
      <FormGroup title="E-mail" className="p-4">
        <Input
          label="Your e-mail"
          icon={faEnvelope}
          type="text"
          placeholder="E-mail"
          id="email"
          name="email"
          value={userData.rows[0].email as string}
          disabled
        />
      </FormGroup>
      <ChangePassword />
      <Connections connections={connectionsResult.rows as UserConnection[]} />
      <Sessions />
      <Actions />
    </BlockElement>
  );
}
