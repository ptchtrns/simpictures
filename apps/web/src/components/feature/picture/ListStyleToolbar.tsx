'use client';

import { Suspense } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGrip, faGripLines } from '@fortawesome/free-solid-svg-icons';
import { Toolbar } from '@/components/common/Tabs';
import type { PreferredListStyle } from '@/lib/utils/listStyle';
import { useListStyle } from './ListStyleProvider';

/** One button that switches to the other list style, showing its icon. */
const ListStyleButton = ({
  listStyle = 'grid',
  setListStyle,
}: {
  listStyle?: PreferredListStyle;
  setListStyle?: (style: PreferredListStyle) => void;
}) => {
  const next = listStyle === 'grid' ? 'list' : 'grid';
  return (
    <Toolbar aria-label="List style">
      <button
        type="button"
        onClick={() => setListStyle?.(next)}
        aria-label={
          next === 'list' ? 'Switch to list view' : 'Switch to grid view'
        }
        className="relative flex items-center py-3 text-sm md:text-base cursor-pointer text-sp-gray-500 dark:text-sp-gray-400"
      >
        <FontAwesomeIcon
          aria-hidden="true"
          className="text-lg"
          icon={next === 'list' ? faGripLines : faGrip}
        />
      </button>
    </Toolbar>
  );
};

const ListStyleToolbarInner = () => {
  const [listStyle, setListStyle] = useListStyle();
  return <ListStyleButton listStyle={listStyle} setListStyle={setListStyle} />;
};

const ListStyleToolbar = () => (
  <Suspense fallback={<ListStyleButton />}>
    <ListStyleToolbarInner />
  </Suspense>
);

export default ListStyleToolbar;
