import type { ReactNode } from 'react';
import Link from 'next/link';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import BlockElement from '@/components/common/BlockElement';

/* Search result linking to an entry page: name, codes and detail lines. */
export const EntryCard = ({
  href,
  title,
  codes,
  details,
}: {
  href: string;
  title: ReactNode;
  codes?: string;
  // Empty ones left out
  details: ReactNode[];
}) => (
  <Link href={href}>
    <BlockElement className="p-6 flex items-center gap-4 h-full">
      <div className="grow min-w-0">
        <span className="block text-xl font-bold truncate">{title}</span>
        {codes && <span className="block font-semibold">{codes}</span>}
        {details.filter(Boolean).map((detail, index) => (
          <span
            key={index}
            className="block text-sp-gray-500 dark:text-sp-gray-400 truncate"
          >
            {detail}
          </span>
        ))}
      </div>
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faAngleRight}
        className="text-xl text-sp-gray-500 dark:text-sp-gray-400"
      />
    </BlockElement>
  </Link>
);
