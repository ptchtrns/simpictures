'use client';

import { useCallback, useContext, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGrip, faGripLines } from '@fortawesome/free-solid-svg-icons';
import { Tab, Tabs, Toolbar, ToolbarButton } from '@/components/common/Tabs';
import useSticky from '@/lib/hooks/useSticky';
import { ThemeContext } from '@/components/layout/ThemeWrapper';
import { usePictureList } from '../picture/PictureListProvider';

const MemberTabs = () => {
  const { setExpandHeaderHeight } = useContext(ThemeContext);
  const { listStyle, setListStyle, filter, setFilter } = usePictureList();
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
        className={`sticky left-0 right-0 top-0 md:top-14.5 ${isSticky ? 'z-15' : ''}`}
      >
        <div className="flex items-center mb-2">
          <Tabs className="flex-1 min-w-0" gap={6}>
            <Tab
              active={filter.status === 'published'}
              onClick={() => {
                if (filter.status === 'published') return;
                setFilter((prev) => ({ ...prev, status: 'published' }));
              }}
            >
              Newest
            </Tab>
            <Tab
              active={filter.status === 'highlighted'}
              onClick={() => {
                if (filter.status === 'highlighted') return;
                setFilter((prev) => ({ ...prev, status: 'highlighted' }));
              }}
            >
              Highlighted
            </Tab>
            <Tab
              active={filter.status === 'queued'}
              onClick={() => {
                if (filter.status === 'queued') return;
                setFilter((prev) => ({ ...prev, status: 'queued' }));
              }}
            >
              Queued
            </Tab>
            <Tab
              active={filter.status === 'rejected'}
              onClick={() => {
                if (filter.status === 'rejected') return;
                setFilter((prev) => ({ ...prev, status: 'rejected' }));
              }}
            >
              Rejected
            </Tab>
          </Tabs>
          <Toolbar gap={6}>
            <ToolbarButton
              onClick={() => setListStyle('masonry')}
              active={listStyle === 'masonry'}
              aria-label="Masonry view"
            >
              <FontAwesomeIcon
                aria-hidden="true"
                className="text-lg pt-1"
                icon={faGrip}
              />
            </ToolbarButton>
            <ToolbarButton
              onClick={() => setListStyle('list')}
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
        </div>
      </div>
    </>
  );
};

export default MemberTabs;
