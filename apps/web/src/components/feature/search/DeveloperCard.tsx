import Link from 'next/link';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import BlockElement from '@/components/common/BlockElement';
import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';
import type { FoundDeveloper } from '@/db/queries/data';

export const DeveloperCard = ({ developer }: { developer: FoundDeveloper }) => {
  const typeLabel = DEVELOPER_TYPES.find(
    ({ value }) => value === developer.type,
  )?.label;
  const addons =
    developer.addonCount === 1 ? '1 addon' : `${developer.addonCount} addons`;

  return (
    <Link href={`/developer/${developer.id}`}>
      <BlockElement className="p-6 flex items-center gap-4 h-full">
        <div className="grow min-w-0">
          <span className="block text-xl font-bold truncate">
            {developer.name}
          </span>
          <span className="block text-sp-gray-500 dark:text-sp-gray-400">
            {[typeLabel, addons].filter(Boolean).join(', ')}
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
