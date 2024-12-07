/**
 * This is the page for member data on member page
 */

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user || user.status !== "moderator") {
    // if no user and no username in url
    redirect("/auth/");
  }

  return (
    <div className="block-element px-6 py-8">
      <h1>Welcome to the moderation panel!</h1>
    </div>
  );
}
