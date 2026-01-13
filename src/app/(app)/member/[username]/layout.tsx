import { PictureListProvider } from "@/components/feature/pictureRefactored/PictureListProvider";
import { ReactNode } from "react";

export default function MemberLayout({
    children,
    pictureModalMember
}: {
    children: ReactNode,
    pictureModalMember: ReactNode
}) {
    return (
        <PictureListProvider key="member">
            {children}
            {pictureModalMember}
        </PictureListProvider>
    );
}