import { redirect } from "next/navigation";
import ChangePassword from "@/components/feature/settings/account/ChangePassword";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import Input from "@/components/common/Input";
import Actions from "@/components/feature/settings/account/Actions";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import pgConnect from "@/lib/db/pgConnect";
import BlockElement from "@/components/common/BlockElement";
import Sessions from "@/components/feature/settings/account/Sessions";

export default async function Page() {
  const client = await pgConnect();
  const user = await getSessionUser();
  if (!user) redirect("/auth/");
  const userData = (
    await client.query(`SELECT sharing, email FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0];
  if (!userData) redirect("/auth/");

  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h2 className="text-xl font-bold">E-mail</h2>
      <Input
        label="Your e-mail"
        icon={faEnvelope}
        type="text"
        placeholder="E-mail"
        id="email"
        name="email"
        value={userData.email as string}
        disabled
      />
      <h2 className="text-xl font-bold">Password</h2>
      <ChangePassword />
      <h2 className="text-xl font-bold">Sessions</h2>
      <Sessions />
      <h2 className="text-xl font-bold">Actions</h2>
      <Actions />
    </BlockElement>
  );
}
