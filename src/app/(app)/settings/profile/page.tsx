/**
 * This is the page for general settings
 */

import { redirect } from "next/navigation";

import GeneralFormPage from "./Form";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";

export const maxDuration = 30;

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    return redirect("/auth/");
  }

  return (
    <>
      <h1 className="text-xl font-bold mb-2">Profile</h1>
      <GeneralFormPage userId={user.id} />
    </>
  );
}
