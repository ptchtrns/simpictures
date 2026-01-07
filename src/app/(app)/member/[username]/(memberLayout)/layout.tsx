import { PictureListProvider } from "@/components/feature/pictureRefactored/PictureListProvider";
import { ReactNode } from "react";

export default function MemberLayout({
  children,
  pictureModal,
}: {
  children: ReactNode;
  pictureModal: ReactNode;
}) {
  const initialMetadata = {
    title: "Should be changed - SimPictures",
    description:
      "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
  };
  return <PictureListProvider initialMetadata={initialMetadata} initialFilter={{ status: "all" }}>{pictureModal}{children}</PictureListProvider>;
}