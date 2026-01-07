import { PictureListProvider } from "@/components/feature/pictureRefactored/PictureListProvider";
import { ReactNode } from "react";

export default function HomeLayout({
  children,
  pictureModal,
}: {
  children: ReactNode;
  pictureModal: ReactNode;
}) {
  const initialMetadata = {
    title: "Home - SimPictures",
    description:
      "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
  };
  return <PictureListProvider initialMetadata={initialMetadata} initialFilter={{ status: "published" }}>{pictureModal}{children}</PictureListProvider>;
}