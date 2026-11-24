import type { ReactNode } from 'react';

import BlockElement from '@/components/common/BlockElement';
import type { PictureSummary } from '@/db/queries/data';
import { FactLists, mutedText, type FactListData } from './EntryBlocks';
import { FeaturedPicture } from './EntryPictures';

/*
 * Header of an entry page: featured picture, name, More menu, facts,
 * lists and a footer.
 */
const EntryHeader = ({
  title,
  labels,
  subtitle,
  featured,
  menu,
  lists,
  footer,
  children,
}: {
  title: string;
  labels?: ReactNode;
  subtitle?: ReactNode;
  featured: PictureSummary['featured'];
  menu?: ReactNode;
  // Shown below the facts
  lists?: FactListData[];
  // Shown at the bottom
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
      {lists && <FactLists lists={lists} />}
      {footer}
    </div>
  </BlockElement>
);

export default EntryHeader;
