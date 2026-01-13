import { PictureListProvider } from "@/components/feature/pictureRefactored/PictureListProvider";
import { ReactNode } from "react";

export default function MemberLayout({
    children,
    pictureModalHome
}: {
    children: ReactNode,
    pictureModalHome: ReactNode
}) {
    return (
        <PictureListProvider key="home">
            <p>asdasd</p>
            
            {children}
            {pictureModalHome}
        </PictureListProvider>
    );
}