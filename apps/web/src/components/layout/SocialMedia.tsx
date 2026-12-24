import {
  faBluesky,
  faDiscord,
  faFacebookF,
  faInstagram,
  faPatreon,
  faYoutube,
} from '@fortawesome/free-brands-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import {
  BLUESKY_URL,
  DISCORD_INVITE_URL,
  FACEBOOK_URL,
  INSTAGRAM_URL,
  PATREON_URL,
  YOUTUBE_URL,
} from '@/lib/constants/links';

const SocialMedia = () => {
  return (
    <div className="flex space-x-3 text-sp-gray-500 dark:text-sp-gray-400 text-lg">
      <Link
        href={DISCORD_INVITE_URL}
        className="hover:text-sp-blue-400"
        aria-label="Discord"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faDiscord} />
      </Link>
      <Link
        href={INSTAGRAM_URL}
        className="hover:text-sp-blue-400"
        aria-label="Instagram"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faInstagram} />
      </Link>
      <Link
        href={FACEBOOK_URL}
        className="hover:text-sp-blue-400"
        aria-label="Facebook"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faFacebookF} />
      </Link>
      <Link
        href={BLUESKY_URL}
        className="hover:text-sp-blue-400"
        aria-label="Bluesky"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faBluesky} />
      </Link>
      <Link
        href={YOUTUBE_URL}
        className="hover:text-sp-blue-400"
        aria-label="YouTube"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faYoutube} />
      </Link>
      <Link
        href={PATREON_URL}
        className="hover:text-sp-blue-400"
        aria-label="Patreon"
      >
        <FontAwesomeIcon aria-hidden="true" icon={faPatreon} />
      </Link>
    </div>
  );
};

export default SocialMedia;
