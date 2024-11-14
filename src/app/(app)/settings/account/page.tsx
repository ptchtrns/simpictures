/**
 * This is the page for member data on member page
 */

import { getUser } from "@/app/actions/user/getUser";
import { redirect } from "next/navigation";
import ChangePassword from "./ChangePassword";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import Actions from "./Actions";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    return redirect("/auth/");
  }
  const res = await getUser(user.username, "username");
  const userObject = res ? JSON.parse(res) : null;
  if (!userObject) {
    // if there is not such user, redirect
    return redirect("/auth/");
  }

  return (
    <>
      <h2 className="text-xl font-bold mb-2">E-mail</h2>
      <StyledInput
        label="Your e-mail"
        icon={faEnvelope}
        type="text"
        placeholder="E-mail"
        id="email"
        name="email"
        value={user.email}
        disabled
      />
      <h2 className="text-xl font-bold mb-2">Password</h2>
      <ChangePassword />
      <h2 className="text-xl font-bold mt-4 mb-2">Actions</h2>
      <Actions />
    </>
  );
}
