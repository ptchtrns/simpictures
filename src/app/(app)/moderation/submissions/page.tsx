/**
 * This is the page for member data on member page
 */

import { redirect } from "next/navigation";
import ListPictures from "../../components/picture/ListPictures";
import { Metadata } from "next";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import { Suspense } from "react";
import Loading from "../loading";

// force-dynamic was disabled here for nextjs 16 update

export const metadata: Metadata = {
  title: "Submissions",
};

export default async function Page() {
  return <Suspense fallback={<Loading />}><SubmissionsGate /></Suspense>
}

const SubmissionsGate = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user || user.status !== "moderator") {
    // if no user and no username in url
    redirect("/auth/");
  }

  return (
    <div className="py-8">
      <ListPictures
        initialPage="/moderation/submissions"
        filter={JSON.stringify({})}
        isPublished="unpublishedWithoutRejected"
        listStyle="list"
        submissionMode={true}
        inverted
      />
    </div>
  );
}
