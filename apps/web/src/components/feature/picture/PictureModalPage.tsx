'use client';

import WarningBlock from '@/components/common/WarningBlock';
import PictureCard from '@/components/feature/picture/PictureCard';
import { usePictureModal } from '@/components/feature/picture/usePictureModal';

const PictureModalPage = () => {
  const { current } = usePictureModal();
  if (!current) return null;
  if (!current.data) {
    return (
      <WarningBlock variation="error" className="m-4">
        Picture not found.
      </WarningBlock>
    );
  }
  return (
    <PictureCard
      key={current.data.id}
      data={current.data}
      disableBlockElementStyles={true}
    />
  );
};

export default PictureModalPage;
