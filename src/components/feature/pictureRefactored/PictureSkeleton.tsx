import SkeletonElement from "@/components/common/SkeletonElement";
import ImageDisplay from "../pictureRefactored/PictureDisplay";

export default function PictureSkeleton({
  image,
  aspectRatio,
  previewHash,
}: {
  image?: string;
  aspectRatio?: string;
  previewHash?: string;
}) {
  return (
    <>
      {image && aspectRatio && previewHash ? (
        <ImageDisplay
          image={image}
          alt={"loading"}
          aspectRatio={aspectRatio}
          previewHash={previewHash}
        />
      ) : (
        <SkeletonElement className="w-full aspect-video rounded-[11px]" />
      )}
      <div>
        <div className="px-6 py-4 grid lg:grid-cols-2 2xl:grid-cols-3 gap-4">
          <SkeletonElement className="h-24 w-full" />
          <SkeletonElement className="h-24 w-full" />
          <SkeletonElement className="h-24 w-full" />
        </div>
      </div>
    </>
  );
}
