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
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { ReactNode, useEffect } from 'react';
import { useSwipeable } from 'react-swipeable';

const arrowClasses =
  'hidden md:flex fixed top-1/2 -translate-y-1/2 h-1/2 w-18 z-20 items-center justify-center';
const prevArrowClasses =
  'left-14 xl:left-34 2xl:left-[calc((100vw-90.25rem)/2)] rounded-l-lg';
const nextArrowClasses =
  'right-14 xl:right-34 2xl:right-[calc((100vw-90.25rem)/2)] rounded-r-lg';

// Without a href the arrow stays in place but is inactive, e.g. at the end of the list.
const PictureArrow = ({
  href,
  icon,
  label,
  className,
}: {
  href: string | null;
  icon: IconDefinition;
  label: string;
  className: string;
}) =>
  href ? (
    <Link
      href={href}
      aria-label={label}
      className={cn(arrowClasses, className, 'group hover:bg-sp-gray-600/25')}
    >
      <RoundedButtonDiv icon={icon} />
    </Link>
  ) : (
    <div
      role="link"
      aria-label={label}
      aria-disabled="true"
      className={cn(arrowClasses, className, 'cursor-not-allowed')}
    >
      <RoundedButtonDiv
        icon={icon}
        className="opacity-50 pointer-events-none"
      />
    </div>
  );

// Only mounted while a picture route is active, the slot is cleared otherwise.
const PictureModalLayout = ({ children }: { children: ReactNode }) => {
  const { prev, next, isInList, goToOrigin } = usePictureModal();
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
      {isInList && (
        <>
          <PictureArrow
            href={prevHref}
            icon={faArrowLeft}
            label="Previous picture"
            className={prevArrowClasses}
          />
          <PictureArrow
            href={nextHref}
            icon={faArrowRight}
            label="Next picture"
            className={nextArrowClasses}
          />
        </>
      )}
      {children}
    </Modal>
  );
};

export default PictureModalLayout;
