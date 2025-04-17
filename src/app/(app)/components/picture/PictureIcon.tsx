import Link from "next/link";
import ImageDisplay from "./ImageDisplay";
import { PictureListItem } from "./ListPictures";
import Image from "next/image";
import { pfpWithPreview } from "@/lib/profileImages";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const previewHash = data.preview_hash;
  const dataURL = blurHashToDataURL(previewHash) || "";
  return (
    <Link
      href={`${process.env.NEXT_PUBLIC_BASE_URL}/picture/${data.id}`}
      className="block w-full with-rounded with-border block-element"
    >
      <ImageDisplay
        image={data.image}
        alt={`Picture by ${data.username}`} /*  */
        aspectRatio={data.aspect_ratio}
        previewHash={dataURL}
        quality={5}
      />
      <div className="flex gap-2 px-3 p-1">
        <span className="text-sm text-color-secondary">by {data.username}</span>
      </div>
    </Link>
  );
};

export default PictureIcon;
