import Link from 'next/link';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import BlockElement from '@/components/common/BlockElement';
import { ADDON_TYPES } from '@/schemas/catalog.schema';
import type { FoundAddon } from '@/db/queries/data';

export const AddonCard = ({ addon }: { addon: FoundAddon }) => {
  const types = addon.types
    .map((type) => ADDON_TYPES.find(({ value }) => value === type)?.label)
    .filter(Boolean);
  const pictures =
    addon.pictureCount === 1 ? '1 picture' : `${addon.pictureCount} pictures`;

  return (
    <Link href={`/addon/${addon.id}`}>
      <BlockElement className="p-6 flex items-center gap-4 h-full">
        <div className="grow min-w-0">
          <span className="block text-xl font-bold truncate">{addon.name}</span>
          {addon.developers.length > 0 && (
            <span className="block font-semibold truncate">
              {addon.developers.join(', ')}
            </span>
          )}
          <span className="block text-sp-gray-500 dark:text-sp-gray-400">
            {[...types, ...addon.designators].join(', ')}
          </span>
          <span className="block text-sp-gray-500 dark:text-sp-gray-400">
            {pictures}
          </span>
        </div>
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faAngleRight}
          className="text-xl text-sp-gray-500 dark:text-sp-gray-400"
        />
      </BlockElement>
    </Link>
  );
};
