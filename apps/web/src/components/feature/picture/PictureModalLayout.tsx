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
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, Suspense, useEffect } from 'react';
import { createPortal } from 'react-dom';

const PictureModalLayoutInner = ({ children }: { children: ReactNode }) => {
  const { isInPictureRoute, current, goToOrigin } = usePictureModal();
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && current?.prev) {
        const href = current.prev.is_published
          ? `/picture/${current.prev.id}`
          : `/picture/preview/${current.prev.preview_uuid}`;
        router.push(href);
      } else if (e.key === 'ArrowRight' && current?.next) {
        const href = current.next.is_published
          ? `/picture/${current.next.id}`
          : `/picture/preview/${current.next.preview_uuid}`;
        router.push(href);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [current, router]);

  return createPortal(
    <Suspense fallback={null}>
      <Modal isOpen={isInPictureRoute} onClose={goToOrigin} isPicture>
        {current && (
          <>
            <RoundedButton
              onClick={goToOrigin}
              icon={faClose}
              className="fixed top-3 right-4 z-20"
            />
            {current.prev && (
              <Link
                href={
                  current.prev.is_published
                    ? `/picture/${current.prev.id}`
                    : `/picture/preview/${current.prev.preview_uuid}`
                }
                className="hidden md:flex fixed top-64 bottom-96 left-14 xl:left-34 2xl:left-[calc((100vw-90.25rem)/2)] w-18 h-auto hover:bg-sp-gray-600/25 z-20 items-center justify-center rounded-l-lg group"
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
                className="hidden md:flex fixed top-64 bottom-96 right-14 xl:right-34 2xl:right-[calc((100vw-90.25rem)/2)] w-18 h-auto hover:bg-sp-gray-600/25 z-20 items-center justify-center rounded-r-lg group"
              >
                <RoundedButtonDiv icon={faArrowRight} />
              </Link>
            )}
            {children}
          </>
        )}
      </Modal>
    </Suspense>,
    document.body,
  );
};

const PictureModalLayout = dynamic(
  () => Promise.resolve(PictureModalLayoutInner),
  { ssr: false },
);

export default PictureModalLayout;
