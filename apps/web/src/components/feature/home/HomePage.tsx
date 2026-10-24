import HomePageOverview from './HomePageOverview';
import PictureFeed from '@/components/feature/picture/PictureFeed';
import { fetchPictureListPage } from '@/services/pictures/getPictures.service';

const HomePage = () => {
  return (
    <div>
      <h1 className="sr-only">SimPictures</h1>
      <HomePageOverview />
      <div className="mt-4">
        <PictureFeed
          variant="home"
          initialFilter={{ status: 'published' }}
          initialData={fetchPictureListPage({ status: 'published' })}
        />
      </div>
    </div>
  );
};

export default HomePage;
