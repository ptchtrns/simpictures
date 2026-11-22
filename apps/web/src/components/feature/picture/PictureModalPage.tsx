'use client';

import WarningBlock from '@/components/common/WarningBlock';
import PictureCard from '@/components/feature/picture/PictureCard';
import PictureSkeleton from '@/components/feature/picture/PictureSkeleton';
import { usePicture } from '@/components/feature/picture/usePictureModal';
import { pictureKey, type PictureKey } from './pictureQueries';

const PictureModalPage = ({ pictureKey: key }: { pictureKey: PictureKey }) => {
  const { data, isPending } = usePicture(key);
  if (isPending) return <PictureSkeleton />;
  if (!data) {
    return (
      <WarningBlock variation="error" className="m-4">
        Picture not found.
      </WarningBlock>
    );
  }
  return (
    <PictureCard
      key={pictureKey(data)}
      data={data}
      disableBlockElementStyles={true}
      // The modal slides between pictures, their images must be ready
      eagerImage
    />
  );
};

export default PictureModalPage;
