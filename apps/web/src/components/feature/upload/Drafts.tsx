'use client';

import PictureCardRow from '../picture/PictureRow';
import { useImagePreparation } from './ImagePreparationProvider';

const Drafts = () => {
  const { drafts } = useImagePreparation();

  return (
    <div className="relative h-full flex flex-col gap-2">
      {drafts.map((draft) => (
        <PictureCardRow data={draft} key={draft.previewUuid} />
      ))}
    </div>
  );
};

export default Drafts;
