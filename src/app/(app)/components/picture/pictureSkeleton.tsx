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
          alt={"Image description"}
          aspectRatio={aspectRatio}
          previewHash={previewHash}
        />
      ) : (
        <div
          className={`w-full relative background-color-secondary aspect-[16/9] rounded-[11px] animate-pulse`}
        ></div>
      )}
      <div>
        <div className="px-6 py-4">
          <div className="h-12 background-color-secondary w-full rounded-xl mb-4 animate-pulse"></div>
          <div className="h-24 background-color-secondary w-full rounded-xl animate-pulse"></div>
        </div>
      </div>
    </>
  );
}
