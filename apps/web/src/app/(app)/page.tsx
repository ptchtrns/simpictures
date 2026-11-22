import HomePage from '@/components/feature/home/HomePage';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';

export async function generateMetadata() {
  return {
    title: 'Home',
  };
}

const Page = ({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>;
}) => {
  return <HomePage searchParams={searchParams} />;
};

export default Page;
