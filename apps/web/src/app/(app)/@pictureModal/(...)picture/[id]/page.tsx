import PictureModalPage from '@/components/feature/picture/PictureModalPage';

// The modal renders on the client only, so there is no server UI to validate.
export const instant = false;

const Page = () => {
  return <PictureModalPage />;
};

export default Page;
