import { redirect } from "next/navigation";
import ListPictures from "@/components/feature/picture/ListPictures";
import { Metadata } from "next";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import CheckAuth from "@/types/CheckAuth";
import { Suspense } from "react";
import Loading from "../loading";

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
