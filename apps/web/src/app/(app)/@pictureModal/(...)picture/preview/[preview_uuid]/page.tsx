'use client';

import PictureCard from '@/components/feature/picture/PictureCard';
import { usePictureModal } from '@/components/feature/picture/usePictureModal';

export default function Page() {
  const { current } = usePictureModal();
  if (!current) return null;
  return (
    <PictureCard
      key={current.data.id}
      data={current.data}
      disableBlockElementStyles={true}
    />
  );
}
