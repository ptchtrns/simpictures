import { pfpWithPreview } from "@/lib/profileImages";
import { faAngleRight } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";

const UserCard = ({
  username,
  pfp,
  previewHash,
  shortBio,
}: {
  username: string;
  pfp: string;
  previewHash: string;
  shortBio: string;
}) => {
  return (
    <Link
      href={`/member/${username}`}
      className="block-element with-border p-6 flex gap-6 items-center"
    >
      <div className="w-[125px] h-[125px] relative inline-block align-top flex-shrink-0">
        <Image
          {...pfpWithPreview(pfp, previewHash)}
          fill
          alt="profile picture"
          quality={100}
          className="border-4 border-white dark:border-bw1 rounded-full whitespace-nowrap"
        />
      </div>
      <div className="grow">
        <span className="block text-xl font-bold">{username}</span>
        <span className="block text-color-secondary">{shortBio}</span>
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

export default UserCard;
