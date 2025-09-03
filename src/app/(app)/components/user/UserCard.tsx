import { displayDate } from "@/lib/displayDate";
import { pfpWithPreview } from "@/lib/profileImages";
import { faAngleRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";

export const HorizontalUserCard = ({
  username,
  pfp,
  previewHash,
  shortBio,
  joined,
  className,
}: {
  username: string;
  pfp: string;
  previewHash: string;
  shortBio: string;
  joined: Date;
  className?: string;
}) => {
  return (
    <Link
      href={`/member/${username}`}
      className={`block-element with-border p-6 flex gap-6 items-center ${className}`}
    >
      <div className="w-[110px] h-[110px] relative inline-block align-top flex-shrink-0">
        <Image
          {...pfpWithPreview(pfp, previewHash)}
          fill
          alt="profile picture"
          quality={100}
          className="border-4 border-white dark:border-sp-gray-700 rounded-full whitespace-nowrap"
        />
      </div>
      <div className="grow">
        <span className="block text-xl font-bold">{username}</span>
        <span className="block text-color-secondary text-sm">
          Joined {displayDate(new Date(joined))}
        </span>
        <span className="text-color-secondary mt-2 line-clamp-2">
          {shortBio}
        </span>
      </div>
      <div>
        <FontAwesomeIcon
          icon={faAngleRight}
          className="text-xl text-color-secondary"
        />
      </div>
    </Link>
  );
};

export const VerticalUserCard = ({
  username,
  pfp,
  previewHash,
  shortBio,
  joined,
  className,
}: {
  username: string;
  pfp: string;
  previewHash: string;
  shortBio: string;
  joined: Date;
  className?: string;
}) => {
  return (
    <Link
      href={`/member/${username}`}
      className={`block-element with-border p-6 flex flex-col gap-4 md:gap-6 items-left h-[320px] ${className}`}
    >
      <div className="flex-shrink-0 grow">
        <div className="w-[140px] h-[140px] relative inline-block">
          <Image
            {...pfpWithPreview(pfp, previewHash)}
            fill
            alt="profile picture"
            quality={100}
            className="border-4 border-white dark:border-sp-gray-700 rounded-full whitespace-nowrap"
          />
        </div>
      </div>
      <div>
        <span className="block text-xl font-bold">{username}</span>
        <span className="block text-color-secondary text-sm">
          Joined {displayDate(new Date(joined))}
        </span>
        <span className="text-color-secondary mt-2 line-clamp-2">
          {shortBio}
        </span>
      </div>
    </Link>
  );
};
