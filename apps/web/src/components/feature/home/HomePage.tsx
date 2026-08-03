import { Suspense } from 'react';
import HomeTabs from './HomeTabs';
import HomePageOverview from './HomePageOverview';
import { PictureListData } from '@/components/feature/picture/PictureListData';
import PictureListSkeleton from '@/components/feature/picture/PictureListSkeleton';

const HomePage = () => {
  return (
    <div>
      <h1 className="sr-only">SimPictures</h1>
      <HomePageOverview />
      <div className="mt-4">
        <HomeTabs />
        <Suspense fallback={<PictureListSkeleton />}>
          <PictureListData filter={{ status: 'published' }} originUrl="/" />
        </Suspense>
      </div>
    </div>
  );
};

export default HomePage;
