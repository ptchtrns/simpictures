import Link from "next/link";
import ImageDisplay from "./ImageDisplay";
import { useContext } from "react";
import { PictureListItem, PicturesContext } from "./ListPictures";
import Image from "next/image";
import { pfpWithPreview } from "@/lib/profileImages";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";

const PictureIcon = ({ data }: { data: PictureListItem }) => {
  const { setListStyle } = useContext(PicturesContext);
  const previewHash = data.preview_hash;
  const dataURL = blurHashToDataURL(previewHash) || "";
  return (
    <Link
      href="#hi"
      className="block w-full with-rounded with-border block-element"
      onClick={() => setListStyle && setListStyle("list")}
    >
      <ImageDisplay
        image={data.image}
        alt={`123123`} /* ${locationPrefixConverter(data.location_prefix)} ${data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string} */
        aspectRatio={data.aspect_ratio}
        previewHash={dataURL}
        quality={5}
      />
      <div className="flex gap-2 p-3">
        <div className="relative size-6 rounded-full">
          <Image
            {...pfpWithPreview(data.pfp, data.pfp_preview_hash)}
            fill
            alt={data.username + " profile picture"}
            quality={100}
            className="rounded-full"
          />
        </div>
        <span>{data.username}</span>
      </div>
    </Link>
  );
};

export default PictureIcon;
