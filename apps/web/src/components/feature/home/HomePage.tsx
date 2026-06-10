'use client';

import {
  Activity,
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useState,
} from 'react';
import HomeTabs from './HomeTabs';
import { Tab, Tabs } from '@/components/common/Tabs';

import {
  HighlightedSlider,
  HighlightedSliderSkeleton,
} from './HighlightedSlider';
import { WhereToFlyAirport } from '@/app/types/data/whereToFly';
import { HomePageBlog, HomePageBlogSkeleton } from './HomePageBlog';
import { IvaoEvent } from '@/app/types/data/ivaoEvent';
import { VatsimEvent } from '@/app/types/data/vatsimEvent';
import { PartialPost } from '@/app/types/data/blog';
import PictureList from '@/components/feature/picture/PictureList';
import { HomePageVatsim, HomePageVatsimSkeleton } from './HomePageVatsim';
import { HomePageIvao, HomePageIvaoSkeleton } from './HomePageIvao';
import {
  HomePageWhere2Fly,
  HomePageWhere2FlySkeleton,
} from './HomePageWhere2Fly';
import { pgFullPicture } from '@/app/types/data/pgPicture';

export const HomeTabsContext = createContext<{
  listOption: 'newest' | 'highlighted';
  setListOption: Dispatch<SetStateAction<'newest' | 'highlighted'>>;
  triggerResetFetch: () => void;
}>({
  listOption: 'newest',
  setListOption: () => {},
  triggerResetFetch: () => {},
});

const HomePage = () => {
  const [activityTab, setActivityTab] = useState<
    'blog' | 'vatsim' | 'ivao' | 'where2fly'
  >('blog');

  const [loading, setLoading] = useState(true);
  const [whereToFly, setWhereToFly] = useState<WhereToFlyAirport[]>([]);
  const [ivaoEvents, setIvaoEvents] = useState<IvaoEvent[]>([]);
  const [vatsimEvents, setVatsimEvents] = useState<VatsimEvent[]>([]);
  const [posts, setPosts] = useState<PartialPost[]>([]);
  const [highlighted, setHighlighted] = useState<pgFullPicture[] | null>(null);

  useEffect(() => {
    const fetchStuff = async () => {
      try {
        const data = await fetch('/api/v1/home')
          .then((r) => r.json())
          .then((res) => res.data);
        setIvaoEvents(data.ivao);
        setVatsimEvents(data.vatsim);
        setWhereToFly(data.where_to_fly);
        setPosts(data.posts);
        setHighlighted(data.highlighted);
      } catch (error) {
        console.error('Failed to fetch home page data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStuff();
  }, []);

  return (
    <div>
      <h1 className="sr-only">SimPictures</h1>
      <div className="w-full flex flex-col lg:flex-row lg:items-stretch gap-2">
        <div className="lg:w-2/3 lg:shrink-0">
          <Tabs gap={6} className="mb-2">
            <Tab active={true}>Highlighted</Tab>
          </Tabs>
          {highlighted ? (
            <HighlightedSlider data={highlighted} />
          ) : (
            <HighlightedSliderSkeleton />
          )}
        </div>
        <div className="lg:w-1/3 lg:shrink-0 flex flex-col">
          <Tabs gap={6} className="mb-2">
            <Tab
              active={activityTab === 'blog'}
              onClick={() => setActivityTab('blog')}
            >
              Blog
            </Tab>
            <Tab
              active={activityTab === 'vatsim'}
              onClick={() => setActivityTab('vatsim')}
            >
              VATSIM
            </Tab>
            <Tab
              active={activityTab === 'ivao'}
              onClick={() => setActivityTab('ivao')}
            >
              IVAO
            </Tab>
            <Tab
              active={activityTab === 'where2fly'}
              onClick={() => setActivityTab('where2fly')}
            >
              Where2Fly
            </Tab>
          </Tabs>
          <Activity mode={activityTab === 'blog' ? 'visible' : 'hidden'}>
            {!loading ? (
              <HomePageBlog data={posts} />
            ) : (
              <HomePageBlogSkeleton />
            )}
          </Activity>
          <Activity mode={activityTab === 'vatsim' ? 'visible' : 'hidden'}>
            {!loading ? (
              <HomePageVatsim data={vatsimEvents} />
            ) : (
              <HomePageVatsimSkeleton />
            )}
          </Activity>
          <Activity mode={activityTab === 'ivao' ? 'visible' : 'hidden'}>
            {!loading ? (
              <HomePageIvao data={ivaoEvents} />
            ) : (
              <HomePageIvaoSkeleton />
            )}
          </Activity>
          <Activity mode={activityTab === 'where2fly' ? 'visible' : 'hidden'}>
            {!loading ? (
              <HomePageWhere2Fly data={whereToFly} />
            ) : (
              <HomePageWhere2FlySkeleton />
            )}
          </Activity>
        </div>
      </div>
      <div className="mt-4">
        <HomeTabs />
        <PictureList filter={{ status: 'published' }} originUrl="/" />
      </div>
    </div>
  );
};

export default HomePage;
