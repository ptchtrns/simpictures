import {
  faBluesky,
  faDiscord,
  faFacebookF,
  faInstagram,
  faYoutube,
} from '@fortawesome/free-brands-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';

export default function SocialMedia() {
  return (
    <div className="flex space-x-3 text-sp-gray-500 dark:text-sp-gray-400 text-lg">
      <Link
        href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? ''}
        className="hover:text-sp-gray-700 dark:hover:text-white"
        aria-label="Discord"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faDiscord} />
      </Link>
      <Link
        href="https://www.instagram.com/simpictures_official/"
        className="hover:text-sp-gray-700 dark:hover:text-white"
        aria-label="Instagram"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faInstagram} />
      </Link>
      <Link
        href="https://www.facebook.com/profile.php?id=61557986474228"
        className="hover:text-sp-gray-700 dark:hover:text-white"
        aria-label="Facebook"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faFacebookF} />
      </Link>
      <Link
        href="https://bsky.app/profile/simpictures.com"
        className="hover:text-sp-gray-700 dark:hover:text-white"
        aria-label="Bluesky"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faBluesky} />
      </Link>
      <Link
        href="https://www.youtube.com/channel/UCaxodXxPg5wg5XFN1C2lrRg"
        className="hover:text-sp-gray-700 dark:hover:text-white"
        aria-label="YouTube"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faYoutube} />
      </Link>
    </div>
  );
}
