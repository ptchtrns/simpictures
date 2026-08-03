import HomeTabs from './HomeTabs';
import HomePageOverview from './HomePageOverview';
import PictureList from '@/components/feature/picture/PictureList';

const HomePage = () => {
  return (
    <div>
      <h1 className="sr-only">SimPictures</h1>
      <HomePageOverview />
      <div className="mt-4">
        <HomeTabs />
        <PictureList filter={{ status: 'published' }} originUrl="/" />
      </div>
    </div>
  );
};

export default HomePage;
