import ImageDisplay from "./ImageDisplay";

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
        <div
          className={`w-full relative background-color-secondary aspect-[16/9] rounded-[11px] animate-pulse`}
        ></div>
      )}
      <div>
        <div className="px-6 py-4 grid lg:grid-cols-2 2xl:grid-cols-3 gap-4">
          <div className="h-24 background-color-secondary w-full rounded-xl with-rounded animate-pulse"></div>
          <div className="h-24 background-color-secondary w-full rounded-xl with-rounded animate-pulse"></div>
          <div className="h-24 background-color-secondary w-full rounded-xl with-rounded animate-pulse"></div>
        </div>
      </div>
    </>
  );
}
