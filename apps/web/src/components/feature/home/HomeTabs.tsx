import { useCallback, useContext, useEffect } from 'react';
import { Tab, Tabs } from '../../common/Tabs';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGrip, faGripLines } from '@fortawesome/free-solid-svg-icons';
import useSticky from '@/hooks/useSticky';
import { ThemeContext } from '../../layout/ThemeWrapper';
import { usePictureList } from '@/components/feature/picture/PictureListProvider';

const HomeTabs = () => {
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
        className={`sticky left-0 right-0 md:backdrop-blur-0 md:bg-transparent dark:md:bg-transparent top-0 md:top-14.5 ${isSticky ? 'z-15' : ''}`}
      >
        <Tabs className={`${!isSticky ? 'mb-2' : ''}`} gap={6}>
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

export default HomeTabs;
