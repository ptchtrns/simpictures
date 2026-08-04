import PictureModalPage from '@/components/feature/picture/PictureModalPage';

// Content is entirely client/query-derived and can legitimately render
// nothing, so it can't be validated for instant navigation.
export const instant = false;

const Page = () => {
  return <PictureModalPage />;
};

export default Page;
