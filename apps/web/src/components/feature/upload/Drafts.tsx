'use client';

import PictureCardRow from '../picture/PictureRow';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { useImagePreparation } from './ImagePreparationProvider';

const Drafts = () => {
  const { drafts, isLoadingDrafts } = useImagePreparation();

  return (
    <div className="relative h-full flex flex-col gap-2">
      {drafts.map((draft) => (
        <PictureCardRow data={draft} key={draft.previewUuid} />
      ))}
      {isLoadingDrafts && (
        <LoadingAnimationCircle className="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" />
      )}
    </div>
  );
};

export default Drafts;
