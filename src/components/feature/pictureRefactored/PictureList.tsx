"use client";

import { usePictureList } from "./PictureListProvider";
import Masonry, { ResponsiveMasonry } from "react-responsive-masonry";
import PictureIcon from "./PictureIcon";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import PictureCard from "./PictureCard";
import PicturePreviewCard from "./PicturePreview";
import { PicturesFilter } from "@/app/api/v1/pictures/route";
import { useEffect } from "react";

const PictureList = ({ filter }: { filter: PicturesFilter }) => {
    const {
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        pictureListItems,
        orderedPictures,
        listStyle,
        setFilter,
    } = usePictureList();
    useEffect(() => {
        setFilter(filter);
    }, [filter])
    const sentinelRef = useInfiniteScroll(fetchNextPage, hasNextPage, isFetchingNextPage);
    return (
        <>
        {listStyle == "masonry" ? (
            <ResponsiveMasonry columnsCountBreakPoints={{ 350: 2, 900: 3 }}>
                <Masonry gutter="6px">
                {pictureListItems.map((picture, index) => {
                    return (
                    <PictureIcon
                        key={picture.id.toString() + "-" + index}
                        data={picture}
                    />
                    );
                })}
                </Masonry>
            </ResponsiveMasonry>
        ) : listStyle == "list" && (
            <div className="flex flex-col gap-4">
            {orderedPictures.map((picture, index) => (
                picture.is_published ? <PictureCard data={picture} key={`picture-full-${index}`} /> : <PicturePreviewCard id={picture.id} image={picture.image} previewHash={picture.preview_hash} aspectRatio={picture.aspect_ratio} key={`picture-full-${index}`} />
            ))}
            </div>
        )}
        <div ref={sentinelRef} className="h-48 flex items-center justify-center">
            {isFetchingNextPage && <LoadingAnimationCircle />}
        </div>
        </>
    );
};

export default PictureList;
