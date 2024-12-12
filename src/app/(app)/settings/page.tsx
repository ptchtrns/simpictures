/**
 * This is the page for member data on member page
 */

import { getUserData } from "@/app/api/v1/member/getUserData";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import { redirect } from "next/navigation";

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }
  const userObject = await getUserData(user.username, "username");
  if (!userObject) {
    // if there is not such user, redirect
    redirect("/auth/");
  }

  redirect("/settings/profile/");
}
