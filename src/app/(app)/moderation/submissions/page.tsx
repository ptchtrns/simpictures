import { redirect } from "next/navigation";
import { Metadata } from "next";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import CheckAuth from "@/types/CheckAuth";
import { PictureListProvider } from "@/components/feature/pictureRefactored/PictureListProvider";
import PictureList from "@/components/feature/pictureRefactored/PictureList";

export const metadata: Metadata = {
  title: "Submissions",
};

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user || user.status !== "moderator") {
    // if no user and no username in url
    redirect("/auth/");
  }

  const initialMetadata = {
    title: "Submissions - SimPictures",
    description:
      "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
  };

  return (
    <PictureListProvider initialMetadata={initialMetadata} initialFilter={{ status: "all" }}>
      <PictureList />
    </PictureListProvider>
  );
}
