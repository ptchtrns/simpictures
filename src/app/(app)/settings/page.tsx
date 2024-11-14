/**
 * This is the page for member data on member page
 */

import { getUser } from "@/app/actions/user/getUser";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import { redirect } from "next/navigation";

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

  return redirect("/settings/profile/");
}
