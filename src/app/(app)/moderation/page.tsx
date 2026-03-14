/**
 * This is the page for member data on member page
 */

import { sessionUserIsModerator } from "@/lib/services/auth/authPredicates";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { redirect } from "next/navigation";

// force-dynamic was disabled here for nextjs 16 update

export default async function Page() {
  const user = await getSessionUser();
  if (!sessionUserIsModerator(user)) {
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
