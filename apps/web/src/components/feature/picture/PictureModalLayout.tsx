'use client';

import Modal from '@/components/common/Modal';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import { usePictureModal } from '@/components/feature/picture/usePictureModal';
import {
  faArrowLeft,
  faArrowRight,
  faClose,
} from '@fortawesome/free-solid-svg-icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { useSwipeable } from 'react-swipeable';

const PictureModalLayout = ({ children }: { children: ReactNode }) => {
  const { isInPictureRoute, current, goToOrigin, disableNavigationInModal } =
    usePictureModal();
  const router = useRouter();

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (disableNavigationInModal) return;
      if (current?.next && isInPictureRoute) {
        const href =
          current.next.status === 'accepted'
            ? `/picture/${current.next.id}`
            : `/picture/preview/${current.next.previewUuid}`;
        router.push(href);
      }
    },
    onSwipedRight: () => {
      if (disableNavigationInModal) return;
      if (current?.prev && isInPictureRoute) {
        const href =
          current.prev.status === 'accepted'
            ? `/picture/${current.prev.id}`
            : `/picture/preview/${current.prev.previewUuid}`;
        router.push(href);
      }
    },
    trackMouse: false,
    preventScrollOnSwipe: true,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disableNavigationInModal) return;
      if (e.key === 'ArrowLeft' && current?.prev && isInPictureRoute) {
        const href =
          current.prev.status === 'accepted'
            ? `/picture/${current.prev.id}`
            : `/picture/preview/${current.prev.previewUuid}`;
        router.push(href);
      } else if (e.key === 'ArrowRight' && current?.next && isInPictureRoute) {
        const href =
          current.next.status === 'accepted'
            ? `/picture/${current.next.id}`
            : `/picture/preview/${current.next.previewUuid}`;
        router.push(href);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [current, router, isInPictureRoute, disableNavigationInModal]);

  return (
    <Modal
      isOpen={isInPictureRoute}
      onClose={goToOrigin}
      isPicture
      label="Picture viewer"
      swipeHandlers={swipeHandlers}
    >
      {current && (
        <>
          <RoundedButton
            onClick={goToOrigin}
            icon={faClose}
            aria-label="Close"
            className="fixed top-3 z-20 right-[calc(1rem+var(--scrollbar-width,0px))]"
          />
          {!disableNavigationInModal && current.prev && (
            <Link
              href={
                current.prev.status === 'accepted'
                  ? `/picture/${current.prev.id}`
                  : `/picture/preview/${current.prev.previewUuid}`
              }
              aria-label="Previous picture"
              className="hidden md:flex fixed top-1/2 -translate-y-1/2 h-1/2 left-14 xl:left-34 2xl:left-[calc((100vw-90.25rem)/2)] w-18 hover:bg-sp-gray-600/25 z-20 items-center justify-center rounded-l-lg group"
            >
              <RoundedButtonDiv icon={faArrowLeft} />
            </Link>
          )}
          {!disableNavigationInModal && current.next && (
            <Link
              href={
                current.next.status === 'accepted'
                  ? `/picture/${current.next.id}`
                  : `/picture/preview/${current.next.previewUuid}`
              }
              aria-label="Next picture"
              className="hidden md:flex fixed top-1/2 -translate-y-1/2 h-1/2 right-14 xl:right-34 2xl:right-[calc((100vw-90.25rem)/2)] w-18 hover:bg-sp-gray-600/25 z-20 items-center justify-center rounded-r-lg group"
            >
              <RoundedButtonDiv icon={faArrowRight} />
            </Link>
          )}
          {children}
        </>
      )}
    </Modal>
  );
};

export default PictureModalLayout;
