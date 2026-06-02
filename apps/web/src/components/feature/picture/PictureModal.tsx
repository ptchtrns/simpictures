'use client';

import Modal from '@/components/common/Modal';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import PictureCard from '@/components/feature/picture/PictureCard';
import { usePictureModal } from '@/components/feature/picture/usePictureModal';
import {
  faArrowLeft,
  faArrowRight,
  faClose,
} from '@fortawesome/free-solid-svg-icons';
import Link from 'next/link';

export const PictureModal = () => {
  const { isInPictureRoute, current, goToOrigin } = usePictureModal();

  return (
    <Modal
      isOpen={isInPictureRoute}
      onClose={goToOrigin}
      isPicture
      label="Picture viewer"
    >
      {current && (
        <>
          <RoundedButton
            onClick={goToOrigin}
            icon={faClose}
            aria-label="Close"
            className="fixed top-3 z-20 right-[calc(1rem+var(--scrollbar-width,0px))]"
          />
          {current.prev && (
            <Link
              href={
                current.prev.is_published
                  ? `/picture/${current.prev.id}`
                  : `/picture/preview/${current.prev.preview_uuid}`
              }
              aria-label="Previous picture"
              className="fixed top-16 bottom-16 left-0 w-18 h-auto hover:bg-sp-gray-600/25 z-20 flex items-center justify-center rounded-r-lg group"
            >
              <RoundedButtonDiv icon={faArrowLeft} />
            </Link>
          )}
          {current.next && (
            <Link
              href={
                current.next.is_published
                  ? `/picture/${current.next.id}`
                  : `/picture/preview/${current.next.preview_uuid}`
              }
              aria-label="Next picture"
              className="fixed top-16 bottom-16 w-18 h-auto hover:bg-sp-gray-600/25 z-20 flex items-center justify-center rounded-l-lg group right-[var(--scrollbar-width,0px)]"
            >
              <RoundedButtonDiv icon={faArrowRight} />
            </Link>
          )}
          <PictureCard
            key={current.data.id}
            data={current.data}
            disableBlockElementStyles={true}
          />
        </>
      )}
    </Modal>
  );
};
