/**
 * This is the page for general settings
 */

import { redirect } from "next/navigation";

import GeneralFormPage from "./Form";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import CheckAuth from "@/types/CheckAuth";
import { getUserData } from "@/app/api/v1/member/getUserData";
import { Suspense } from "react";
import Loading from "../loading";
import BlockElement from "@/components/common/BlockElement";

export default async function Page() {
  return <Suspense fallback={<Loading />}><ProfileSettingsGate /></Suspense>
}

const ProfileSettingsGate = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }

  const userObject = await getUserData({ id: user.id });

  if (!userObject) {
    // if no user and no username in url
    redirect("/auth/");
  }

  return (
    <BlockElement className="px-6 py-4 w-full">
      <h1 className="text-xl font-bold mt-4 mb-2">Profile</h1>
      <GeneralFormPage userObject={userObject} />
    </BlockElement>
  );
}
