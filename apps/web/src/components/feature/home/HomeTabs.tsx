import { useCallback, useContext, useEffect } from 'react';
import { Tab, Tabs, Toolbar, ToolbarButton } from '../../common/Tabs';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGrip, faGripLines } from '@fortawesome/free-solid-svg-icons';
import useSticky from '@/lib/hooks/useSticky';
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
        <div className={`flex items-center ${!isSticky ? 'mb-2' : ''}`}>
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

export default HomeTabs;
