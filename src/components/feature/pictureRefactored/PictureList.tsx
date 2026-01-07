"use client";

import { usePictureList } from "./PictureListProvider";
import Masonry, { ResponsiveMasonry } from "react-responsive-masonry";
import PictureIcon from "./PictureIcon";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import PictureCard from "./PictureCard";

const PictureList = () => {
    const {
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        pictureListItems,
        orderedPictures,
        listStyle,
    } = usePictureList();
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
                <PictureCard data={picture} key={`picture-full-${index}`} />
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
