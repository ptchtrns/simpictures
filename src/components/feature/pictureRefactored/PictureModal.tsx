"use client";

import Modal from "@/components/common/Modal";
import { RoundedButton, RoundedButtonDiv } from "@/components/common/RoundedButton";
import PictureCard from "@/components/feature/pictureRefactored/PictureCard";
import { usePictureList } from "@/components/feature/pictureRefactored/PictureListProvider";
import { faArrowLeft, faArrowRight, faClose } from "@fortawesome/free-solid-svg-icons";
import { useParams, usePathname, useRouter } from "next/navigation";
import PictureSkeleton from "./PictureSkeleton";

export const PictureModal = () => {
    const { originUrl, pictureById, goToPrev, goToNext } = usePictureList();
    const params = useParams();
    const router = useRouter();
    const pathname = usePathname();
    const id = Number(params.id);
    const data = pictureById[id];
    if(!data || pathname == originUrl) return null;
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

export const PictureModalSkeleton = () => {
    return (
        <Modal isOpen={true} setIsOpen={() => {}} isPicture={true}>
            <PictureSkeleton />
        </Modal>
    )
}