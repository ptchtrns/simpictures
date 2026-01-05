"use client";

import { usePictureList } from "./PictureListProvider";
import Masonry, { ResponsiveMasonry } from "react-responsive-masonry";
import PictureIcon from "./PictureIcon";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";

const PictureList = () => {
    const { fetchNextPage, hasNextPage, isFetchingNextPage, pictureListItems } = usePictureList();
    const sentinelRef = useInfiniteScroll(fetchNextPage, hasNextPage, isFetchingNextPage);
    return (
        <>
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
            <div ref={sentinelRef} className="h-48 flex items-center justify-center">
                {isFetchingNextPage && <LoadingAnimationCircle />}
            </div>
        </>
    );
};

export default PictureList;
