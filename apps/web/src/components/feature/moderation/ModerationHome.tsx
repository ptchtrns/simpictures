import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import BlockElement from '@/components/common/BlockElement';
import {
  sessionUserIsAdmin,
  sessionUserIsScreener,
} from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  toolLinks,
  externalServiceLinks,
  externalResourceLinks,
  ModerationLink,
} from '@/components/feature/moderation/moderationLinks';

const LinkTiles = ({ links }: { links: ModerationLink[] }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
    {links.map((link) => (
      <Link
        key={link.href}
        href={link.href}
        {...(link.isExternal && {
          target: '_blank',
          rel: 'noopener noreferrer',
        })}
      >
        <BlockElement
          bgVariant="alternative"
          className="flex flex-col items-center justify-center gap-2 p-4 h-full text-center hover:bg-sp-gray-200 dark:hover:bg-sp-gray-700 transition-colors"
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={link.icon}
            className="text-2xl"
          />
          <span className="text-sm font-medium">{link.text}</span>
        </BlockElement>
      </Link>
    ))}
  </div>
);

const ModerationHome = ({ user }: { user: SessionUserRow }) => {
  const visibleToolLinks = toolLinks.filter((link) => {
    if (link.href === '/moderation') return false;
    if (link.visibleTo === 'screener') return sessionUserIsScreener(user);
    if (link.visibleTo === 'admin') return sessionUserIsAdmin(user);
    return true;
  });

  return (
    <BlockElement className="flex flex-col gap-6 p-4">
      <div>
        <h1 className="text-xl font-bold">Hey, {user.username}!</h1>
        <p className="mt-1">Welcome to the moderation panel.</p>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-normal text-sp-gray-500 dark:text-sp-gray-400">
          Tools
        </h2>
        <LinkTiles links={visibleToolLinks} />
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-normal text-sp-gray-500 dark:text-sp-gray-400">
          Services
        </h2>
        <LinkTiles links={externalServiceLinks} />
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-normal text-sp-gray-500 dark:text-sp-gray-400">
          Resources
        </h2>
        <LinkTiles links={externalResourceLinks} />
      </div>
    </BlockElement>
  );
};

export default ModerationHome;
