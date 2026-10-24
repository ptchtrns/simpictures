'use client';

import WarningBlock from '@/components/common/WarningBlock';
import PictureCard from '@/components/feature/picture/PictureCard';
import PictureSkeleton from '@/components/feature/picture/PictureSkeleton';
import {
  usePicture,
  usePictureRouteKey,
} from '@/components/feature/picture/usePictureModal';
import { pictureKey } from './pictureQueries';

const PictureModalPage = () => {
  const { data, isPending } = usePicture(usePictureRouteKey());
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
    />
  );
};

export default PictureModalPage;
