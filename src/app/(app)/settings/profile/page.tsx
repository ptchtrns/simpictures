/**
 * This is the page for general settings
 */

import { redirect } from "next/navigation";

import GeneralFormPage from "./Form";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import { getUserData } from "@/app/api/v1/member/getUserData";

export const maxDuration = 30;

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }

  const userObject = await getUserData(user.id, "id");

  if (!userObject) {
    // if no user and no username in url
    redirect("/auth/");
  }

  return (
    <>
      <h1 className="text-xl font-bold mb-2">Profile</h1>
      <GeneralFormPage userObject={userObject} />
    </>
  );
}
