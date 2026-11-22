'use client';

import { ReactNode, Ref, useCallback, useContext, useEffect } from 'react';
import { Tab, Tabs } from '@/components/common/Tabs';
import useSticky from '@/lib/hooks/useSticky';
import { cn } from '@/lib/utils/cn';
import { ThemeContext } from '@/components/layout/ThemeWrapper';
import ListStyleToolbar from '../picture/ListStyleToolbar';
import type { PictureStatus } from '@/schemas/pictureList.schema';

const MemberTabs = ({
  sameUserMode,
  status,
  onStatusChange,
  controls,
  rowRef,
}: {
  sameUserMode: boolean;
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
          'sticky left-0 right-0 top-0 md:top-14.5 flex items-center mb-2',
          isSticky && 'z-15',
        )}
      >
        <Tabs className="flex-1 min-w-0" gap={6}>
          <Tab
            active={status === 'published'}
            onClick={() => onStatusChange('published')}
          >
            Public
          </Tab>
          <Tab
            active={status === 'highlighted'}
            onClick={() => onStatusChange('highlighted')}
          >
            Highlighted
          </Tab>
          {sameUserMode && (
            <>
              <Tab
                active={status === 'drafted'}
                onClick={() => onStatusChange('drafted')}
              >
                Drafts
              </Tab>
              <Tab
                active={status === 'queued'}
                onClick={() => onStatusChange('queued')}
              >
                Queued
              </Tab>
              <Tab
                active={status === 'rejected'}
                onClick={() => onStatusChange('rejected')}
              >
                Rejected
              </Tab>
            </>
          )}
        </Tabs>
        {controls}
        <ListStyleToolbar />
      </div>
    </>
  );
};

export default MemberTabs;
