import { Suspense } from 'react';
import { Tab, Tabs } from '@/components/common/Tabs';
import { HighlightedSliderSkeleton } from './HighlightedSlider';
import { HighlightedSliderData } from './HighlightedSliderData';
import HomePageActivityTabs from './HomePageActivityTabs';
import { HomePageBlogSkeleton } from './HomePageBlog';
import { HomePageVatsimData } from './HomePageVatsimData';
import { HomePageVatsimSkeleton } from './HomePageVatsim';
import { HomePageIvaoData } from './HomePageIvaoData';
import { HomePageIvaoSkeleton } from './HomePageIvao';
import {
  HomePageWhere2FlyData,
  HomePageWhere2FlySkeleton,
} from './HomePageWhere2Fly';
import { HomePageBlogData } from './HomePageBlogData';

const HomePageOverview = () => {
  return (
    <div className="w-full flex flex-col lg:flex-row lg:items-stretch gap-2">
      <div className="lg:w-2/3 lg:shrink-0">
        <Tabs gap={6} className="mb-2">
          <Tab active={true}>Highlighted</Tab>
        </Tabs>
        <Suspense fallback={<HighlightedSliderSkeleton />}>
          <HighlightedSliderData />
        </Suspense>
      </div>
      <HomePageActivityTabs
        blog={
          <Suspense fallback={<HomePageBlogSkeleton />}>
            <HomePageBlogData />
          </Suspense>
        }
        vatsim={
          <Suspense fallback={<HomePageVatsimSkeleton />}>
            <HomePageVatsimData />
          </Suspense>
        }
        ivao={
          <Suspense fallback={<HomePageIvaoSkeleton />}>
            <HomePageIvaoData />
          </Suspense>
        }
        where2fly={
          <Suspense fallback={<HomePageWhere2FlySkeleton />}>
            <HomePageWhere2FlyData />
          </Suspense>
        }
      />
    </div>
  );
};

export default HomePageOverview;
