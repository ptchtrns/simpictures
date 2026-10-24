'use client';

import Modal from '@/components/common/Modal';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import { usePictureModal } from '@/components/feature/picture/usePictureModal';
import { pictureHref } from '@/components/feature/picture/pictureQueries';
import { cn } from '@/lib/utils/cn';
import {
  faArrowLeft,
  faArrowRight,
  faClose,
} from '@fortawesome/free-solid-svg-icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { useSwipeable } from 'react-swipeable';

const arrowClasses =
  'hidden md:flex fixed top-1/2 -translate-y-1/2 h-1/2 w-18 z-20 items-center justify-center group';
const prevArrowClasses =
  'left-14 xl:left-34 2xl:left-[calc((100vw-90.25rem)/2)] rounded-l-lg';
const nextArrowClasses =
  'right-14 xl:right-34 2xl:right-[calc((100vw-90.25rem)/2)] rounded-r-lg';

// Only mounted while a picture route is active, the slot is cleared otherwise.
const PictureModalLayout = ({ children }: { children: ReactNode }) => {
  const { prev, next, goToOrigin } = usePictureModal();
  const router = useRouter();

  const prevHref = prev && pictureHref(prev);
  const nextHref = next && next !== 'loading' ? pictureHref(next) : null;

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (nextHref) router.push(nextHref);
    },
    onSwipedRight: () => {
      if (prevHref) router.push(prevHref);
    },
    trackMouse: false,
    preventScrollOnSwipe: true,
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Arrow keys move the caret in the comment form instead
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input, textarea, [contenteditable="true"]')
      )
        return;
      if (e.key === 'ArrowLeft' && prevHref) router.push(prevHref);
      else if (e.key === 'ArrowRight' && nextHref) router.push(nextHref);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router, prevHref, nextHref]);

  return (
    <Modal
      isOpen
      onClose={goToOrigin}
      isPicture
      label="Picture viewer"
      swipeHandlers={swipeHandlers}
    >
      <RoundedButton
        onClick={goToOrigin}
        icon={faClose}
        aria-label="Close"
        className="fixed top-3 z-20 right-[calc(1rem+var(--scrollbar-width,0px))]"
      />
      {prevHref && (
        <Link
          href={prevHref}
          aria-label="Previous picture"
          className={cn(
            arrowClasses,
            prevArrowClasses,
            'hover:bg-sp-gray-600/25',
          )}
        >
          <RoundedButtonDiv icon={faArrowLeft} />
        </Link>
      )}
      {nextHref && (
        <Link
          href={nextHref}
          aria-label="Next picture"
          className={cn(
            arrowClasses,
            nextArrowClasses,
            'hover:bg-sp-gray-600/25',
          )}
        >
          <RoundedButtonDiv icon={faArrowRight} />
        </Link>
      )}
      {/* Keeps the arrow in place while the next page loads */}
      {next === 'loading' && (
        <div
          aria-hidden="true"
          className={cn(arrowClasses, nextArrowClasses, 'opacity-50')}
        >
          <RoundedButtonDiv icon={faArrowRight} />
        </div>
      )}
      {children}
    </Modal>
  );
};

export default PictureModalLayout;
