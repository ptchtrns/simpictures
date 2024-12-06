/**
 * This is the page for member data on member page
 */

import { redirect } from "next/navigation";
import ChangePassword from "./ChangePassword";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import Actions from "./Actions";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import PictureSharingForm from "./PictureSharing";
import pgConnect from "@/lib/pgConnect";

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
    <>
      <h2 className="text-xl font-bold mb-2">Picture sharing</h2>
      <PictureSharingForm sharing={userData.sharing as boolean} />
      <h2 className="text-xl font-bold mb-2">E-mail</h2>
      <StyledInput
        label="Your e-mail"
        icon={faEnvelope}
        type="text"
        placeholder="E-mail"
        id="email"
        name="email"
        value={userData.email as string}
        disabled
      />
      <h2 className="text-xl font-bold mb-2">Password</h2>
      <ChangePassword />
      <h2 className="text-xl font-bold mt-4 mb-2">Actions</h2>
      <Actions />
    </>
  );
}
