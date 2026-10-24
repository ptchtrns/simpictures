'use client';

import { Suspense } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGrip, faGripLines } from '@fortawesome/free-solid-svg-icons';
import { Toolbar, ToolbarButton } from '@/components/common/Tabs';
import type { PreferredListStyle } from '@/lib/utils/listStyle';
import { useListStyle } from './PictureListProvider';

const ListStyleButtons = ({
  listStyle,
  setListStyle,
}: {
  listStyle?: PreferredListStyle;
  setListStyle?: (style: PreferredListStyle) => void;
}) => (
  <Toolbar gap={6}>
    <ToolbarButton
      onClick={() => setListStyle?.('grid')}
      active={listStyle === 'grid'}
      aria-label="Grid view"
    >
      <FontAwesomeIcon
        aria-hidden="true"
        className="text-lg pt-1"
        icon={faGrip}
      />
    </ToolbarButton>
    <ToolbarButton
      onClick={() => setListStyle?.('list')}
      active={listStyle === 'list'}
      aria-label="List view"
    >
      <FontAwesomeIcon
        aria-hidden="true"
        className="text-lg pt-1"
        icon={faGripLines}
      />
    </ToolbarButton>
  </Toolbar>
);

const ListStyleToolbarInner = () => {
  const [listStyle, setListStyle] = useListStyle();
  return <ListStyleButtons listStyle={listStyle} setListStyle={setListStyle} />;
};

const ListStyleToolbar = () => (
  <Suspense fallback={<ListStyleButtons />}>
    <ListStyleToolbarInner />
  </Suspense>
);

export default ListStyleToolbar;
