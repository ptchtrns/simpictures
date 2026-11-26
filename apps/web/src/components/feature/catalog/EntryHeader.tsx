import type { ReactNode } from 'react';

import BlockElement from '@/components/common/BlockElement';
import type { PictureSummary } from '@/db/queries/data';
import { mutedText } from './EntryBlocks';
import { FeaturedPicture } from './EntryPictures';

/*
 * Header of an entry page: featured picture, name, More menu, facts and an
 * optional footer below a border.
 */
const EntryHeader = ({
  title,
  labels,
  subtitle,
  featured,
  menu,
  footer,
  children,
}: {
  title: string;
  labels?: ReactNode;
  subtitle?: ReactNode;
  featured: PictureSummary['featured'];
  menu?: ReactNode;
  footer?: ReactNode;
  // Facts
  children: ReactNode;
}) => (
  <BlockElement>
    {featured && <FeaturedPicture picture={featured} />}
    <div className="p-6">
      <div className="flex items-start gap-4">
        <div className="grow min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-3xl font-bold break-words">{title}</h1>
            {labels}
          </div>
          {subtitle && (
            <div className={`mt-1 break-words ${mutedText}`}>{subtitle}</div>
          )}
          <div className="mt-4">{children}</div>
        </div>
        {menu}
      </div>
    </div>
    {footer && (
      <div className="px-6 py-3 border-t border-sp-gray-200 dark:border-sp-gray-600">
        {footer}
      </div>
    )}
  </BlockElement>
);

export default EntryHeader;
