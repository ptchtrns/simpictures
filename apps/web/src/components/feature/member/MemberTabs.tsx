'use client';

import { useCallback, useContext, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGrip, faGripLines } from '@fortawesome/free-solid-svg-icons';
import { Tab, Tabs } from '@/components/common/Tabs';
import useSticky from '@/hooks/useSticky';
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
        <Tabs className={`mb-2`} gap={6}>
          <Tab
            active={filter.status === 'all'}
            onClick={() => {
              if (filter.status === 'all') return;
              setFilter((prev) => ({ ...prev, status: 'all' }));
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
          <div className="grow"></div>
          <Tab
            onClick={() => setListStyle('masonry')}
            active={listStyle === 'masonry'}
            activeStyle="color"
          >
            <FontAwesomeIcon className="text-lg pt-1" icon={faGrip} />
          </Tab>
          <Tab
            onClick={() => setListStyle('list')}
            active={listStyle === 'list'}
            activeStyle="color"
          >
            <FontAwesomeIcon className="text-lg pt-1" icon={faGripLines} />
          </Tab>
        </Tabs>
      </div>
    </>
  );
};

export default MemberTabs;
