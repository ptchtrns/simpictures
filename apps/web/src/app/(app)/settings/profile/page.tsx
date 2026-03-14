/**
 * This is the page for general settings
 */

import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { getUserData } from "@/app/api/v1/member/getUserData";
import BlockElement from "@/components/common/BlockElement";
import ProfileForm from "@/components/feature/settings/profile/ProfileForm";

export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/");
  const userObject = await getUserData({ id: user.id });
  if (!userObject) redirect("/auth/");

  return (
    <BlockElement className="px-6 py-4 w-full">
      <h1 className="text-xl font-bold mt-4 mb-2">Profile</h1>
      <ProfileForm userObject={userObject} />
    </BlockElement>
  );
}
