/**
 * This is the page for member data on member page
 */

import { redirect } from "next/navigation";
import ChangePassword from "./ChangePassword";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import Input from "@/components/common/Input";
import Actions from "./Actions";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import CheckAuth from "@/types/CheckAuth";
import pgConnect from "@/lib/db/pgConnect";
import BlockElement from "@/components/common/BlockElement";

export default async function Page() {
  const client = await pgConnect();
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }
  const userData = (
    await client.query(`SELECT sharing, email FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0];
  if (!userData) {
    // if there is not such user, redirect
    redirect("/auth/");
  }

  return (
    <BlockElement className="px-6 py-4 w-full">
      <h2 className="text-xl font-bold mt-4 mb-2">E-mail</h2>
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
      <h2 className="text-xl font-bold mt-4 mb-2">Password</h2>
      <ChangePassword />
      <h2 className="text-xl font-bold mt-4 mb-2">Actions</h2>
      <Actions />
    </BlockElement>
  );
}
