import Image from "next/image";

export default function ImageDisplay({
  image,
  alt,
  aspectRatio,
  previewHash,
  noRounded,
  quality = 100,
}: {
  image: string;
  alt: string;
  aspectRatio: string;
  previewHash: string;
  noRounded?: boolean;
  quality?: number;
}) {
  const src = `https://d1ikoftgz8tdc3.cloudfront.net/${image}.jpg`;

  return (
    <div className={`w-full relative`} style={{ aspectRatio: aspectRatio }}>
      <Image
        src={src}
        alt={alt}
        fill={true}
        className={`object-cover ${!noRounded && "rounded-[11px]"}`}
        placeholder="blur"
        blurDataURL={previewHash}
        quality={quality}
      />
    </div>
  );
}
