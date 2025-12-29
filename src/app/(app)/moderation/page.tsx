/**
 * This is the page for member data on member page
 */

import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import CheckAuth from "@/types/CheckAuth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Loading from "./loading";

// force-dynamic was disabled here for nextjs 16 update

export default async function Page() {
  return <Suspense fallback={<Loading />}><ModerationGate /></Suspense>
}

const ModerationGate = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user || user.status !== "moderator") {
    // if no user and no username in url
    redirect("/auth/");
  }

  return (
    <div>
      <h1 className="mb-6 mt-6 block">Hey, {user.username}!</h1>
      <p className="mb-4 mt-3 block">Welcome to the moderation panel.</p>
    </div>
  );
}
