"use client";

import Modal from "@/components/common/Modal";
import { RoundedButton, RoundedButtonDiv } from "@/components/common/RoundedButton";
import PictureCard from "@/components/feature/pictureRefactored/PictureCard";
import { usePictureList } from "@/components/feature/pictureRefactored/PictureListProvider";
import { faArrowLeft, faArrowRight, faClose } from "@fortawesome/free-solid-svg-icons";
import { useParams, usePathname, useRouter } from "next/navigation";

export const PictureModal = () => {
    const { originUrl, pictureById, goToPrev, goToNext } = usePictureList();
    const params = useParams();
    const router = useRouter();
    const pathname = usePathname();
    const id = Number(params.id);
    const uuid = params.preview_uuid;
    const data = pictureById?.[id];
    // The plan is to
    // get id or uuid from the url, if preview
    // first find out if it is inside of PictureListProvider
    // if not inside, then fetch by ourselves
    // in case not exists or no access to the picture in question, return 404
    // in case exists, render the picture. buttons for navigation will not be needed
    if(!data || !pathname.startsWith("/picture")) return null;
    return (
        <Modal isOpen={true} setIsOpen={() => router.push(originUrl)} isPicture={true}>
            <RoundedButton onClick={() => router.push(originUrl)} icon={faClose} className="fixed top-3 right-4 z-20" />
            {data.prev && (
            <button onClick={goToPrev} className="fixed top-16 bottom-16 left-0 w-18 h-auto hover:bg-sp-gray-600/25 z-20 flex items-center justify-center rounded-r-lg group">
                <RoundedButtonDiv icon={faArrowLeft} />
            </button>
            )}
            {data.next && (
            <button onClick={goToNext} className="fixed top-16 right-0 bottom-16 w-18 h-auto hover:bg-sp-gray-600/25 z-20 flex items-center justify-center rounded-l-lg group">
                <RoundedButtonDiv icon={faArrowRight} />
            </button>
            )}
            <PictureCard data={data.data} disableBlockElementStyles={true} />
        </Modal>
    );
};
