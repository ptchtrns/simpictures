import {
  faBluesky,
  faDiscord,
  faFacebookF,
  faInstagram,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

export default function SocialMedia() {
  return (
    <div className="flex space-x-3 text-sp-gray-500 dark:text-sp-gray-400 text-lg">
      <Link
        href="https://discord.gg/s2AkCsBPj3"
        className="hover:text-sp-gray-700 dark:hover:text-white"
      >
        <FontAwesomeIcon icon={faDiscord} />
      </Link>
      <Link
        href="https://www.instagram.com/simpictures_official/"
        className="hover:text-sp-gray-700 dark:hover:text-white"
      >
        <FontAwesomeIcon icon={faInstagram} />
      </Link>
      <Link
        href="https://www.facebook.com/profile.php?id=61557986474228"
        className="hover:text-sp-gray-700 dark:hover:text-white"
      >
        <FontAwesomeIcon icon={faFacebookF} />
      </Link>
      <Link
        href="https://bsky.app/profile/simpictures.com"
        className="hover:text-sp-gray-700 dark:hover:text-white"
      >
        <FontAwesomeIcon icon={faBluesky} />
      </Link>
      <Link
        href="https://www.youtube.com/channel/UCaxodXxPg5wg5XFN1C2lrRg"
        className="hover:text-sp-gray-700 dark:hover:text-white"
      >
        <FontAwesomeIcon icon={faYoutube} />
      </Link>
    </div>
  );
}
