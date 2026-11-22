'use client';

import { ReactNode, Ref, useCallback, useContext, useEffect } from 'react';
import { Tab, Tabs } from '../../common/Tabs';
import useSticky from '@/lib/hooks/useSticky';
import { cn } from '@/lib/utils/cn';
import { ThemeContext } from '../../layout/ThemeWrapper';
import ListStyleToolbar from '@/components/feature/picture/ListStyleToolbar';
import type { PictureStatus } from '@/schemas/pictureList.schema';

const HomeTabs = ({
  status,
  onStatusChange,
  controls,
  rowRef,
}: {
  status: PictureStatus;
  onStatusChange: (status: PictureStatus) => void;
  /** Sort and filter buttons, next to the list style ones. */
  controls?: ReactNode;
  /** The tab row, which the filter panel lines up with. */
  rowRef?: Ref<HTMLDivElement>;
}) => {
  const { setExpandHeaderHeight } = useContext(ThemeContext);
  const { ref, isSticky } = useSticky(58);
  useEffect(() => {
    setExpandHeaderHeight(isSticky);
  }, [setExpandHeaderHeight, isSticky]);

  const resetHeaderHeight = useCallback(
    () => setExpandHeaderHeight(false),
    [setExpandHeaderHeight],
  );
  useEffect(() => {
    return () => resetHeaderHeight();
  }, [resetHeaderHeight]);
  return (
    <>
      <div ref={ref} />
      <div
        ref={rowRef}
        className={cn(
          'sticky left-0 right-0 md:backdrop-blur-0 md:bg-transparent dark:md:bg-transparent top-0 md:top-14.5 flex items-center',
          isSticky ? 'z-15' : 'mb-2',
        )}
      >
        <Tabs className="flex-1 min-w-0" gap={6}>
          <Tab
            active={status === 'published'}
            onClick={() => onStatusChange('published')}
          >
            All
          </Tab>
          <Tab
            active={status === 'highlighted'}
            onClick={() => onStatusChange('highlighted')}
          >
            Highlighted
          </Tab>
        </Tabs>
        {controls}
        <ListStyleToolbar />
      </div>
    </>
  );
};

export default HomeTabs;
