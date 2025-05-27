import Image from "next/image";
import { MouseEvent } from "react";

export default function ImageDisplay({
  image,
  alt,
  aspectRatio,
  previewHash,
  noRounded,
  quality = 100,
  onClick,
  priority = false,
  draggable = true,
}: {
  image: string;
  alt: string;
  aspectRatio: string;
  previewHash: string;
  noRounded?: boolean;
  quality?: number;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  priority?: boolean;
  draggable?: boolean;
}) {
  const src = `https://d1ikoftgz8tdc3.cloudfront.net/${image}.jpg`;

  const onClickHandler = (e: MouseEvent<HTMLElement>) => {
    if (onClick) onClick(e);
  };

  return (
    <div
      className={`w-full relative ${onClick && "cursor-pointer"}`}
      style={{ aspectRatio: aspectRatio }}
      onClick={onClickHandler}
    >
      <Image
        src={src}
        alt={alt}
        fill={true}
        className={`object-cover ${!noRounded && "rounded-[11px]"}`}
        placeholder="blur"
        blurDataURL={previewHash}
        quality={quality}
        priority={priority}
        draggable={draggable}
      />
    </div>
  );
}
