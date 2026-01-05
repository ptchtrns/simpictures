"use client";

import Modal from "@/components/common/Modal";
import PictureCard from "@/components/feature/pictureRefactored/PictureCard";
import { usePictureList } from "@/components/feature/pictureRefactored/PictureListProvider";
import { useParams, usePathname, useRouter } from "next/navigation";

export const PictureModal = () => {
    const { originUrl, getPictureById } = usePictureList();
    const params = useParams();
    const router = useRouter();
    const pathname = usePathname();
    const id = Number(params.id);
    const data = getPictureById(id);
    if(!data || pathname == originUrl) return null;
    return (
        <Modal isOpen={true} setIsOpen={() => router.push(originUrl)} isPicture={true}>
            <PictureCard data={data} disableBlockElementStyles={true} />
        </Modal>
    );
};