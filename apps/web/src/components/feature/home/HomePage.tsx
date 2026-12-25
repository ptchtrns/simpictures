import HomePageOverview from './HomePageOverview';
import PictureFeedData, {
  type PageSearchParams,
} from '@/components/feature/picture/PictureFeedData';
import RecapBanner from '@/components/feature/recap/RecapBanner';

const HomePage = ({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>;
}) => {
  return (
    <div>
      <h1 className="sr-only">Flight simulator screenshots</h1>
      <RecapBanner />
      <HomePageOverview />
      <div className="mt-4">
        <PictureFeedData variant="home" searchParams={searchParams} />
      </div>
    </div>
  );
};

export default HomePage;
