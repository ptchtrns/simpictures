'use client';

import Modal from '@/components/common/Modal';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import { usePictureModal } from '@/components/feature/picture/usePictureModal';
import {
  pictureHref,
  pictureKey,
  type PictureAddress,
} from '@/components/feature/picture/pictureQueries';
import { openPicture } from '@/components/feature/picture/pictureHistory';
import { usePictureSwipe } from '@/components/feature/picture/usePictureSwipe';
import PictureLink from '@/components/feature/picture/PictureLink';
import BlockElement from '@/components/common/BlockElement';
import PictureModalPage from '@/components/feature/picture/PictureModalPage';
import { cn } from '@/lib/utils/cn';
import {
  faArrowLeft,
  faArrowRight,
  faClose,
} from '@fortawesome/free-solid-svg-icons';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { type Ref, useEffect } from 'react';

// Desktop arrows sit beside the card, the mobile ones in the bottom bar.
const arrowVariantClasses = {
  side: 'hidden md:flex fixed top-1/2 -translate-y-1/2 h-1/2 w-18 z-20',
  bar: 'flex',
};
const prevArrowClasses =
  'left-14 xl:left-34 2xl:left-[calc((100vw-90.25rem)/2)] rounded-l-lg';
const nextArrowClasses =
  'right-14 xl:right-34 2xl:right-[calc((100vw-90.25rem)/2)] rounded-r-lg';
const barButtonClasses = 'size-11';

// Without a href the arrow stays in place but is inactive, e.g. at the end of the list.
const PictureArrow = ({
  href,
  icon,
  label,
  variant,
  className,
}: {
  href: string | null;
  icon: IconDefinition;
  label: string;
  variant: keyof typeof arrowVariantClasses;
  className?: string;
}) => {
  const classes = cn(
    arrowVariantClasses[variant],
    'items-center justify-center',
    className,
  );
  const buttonClasses = variant === 'bar' ? barButtonClasses : undefined;
  return href ? (
    <PictureLink
      href={href}
      aria-label={label}
      className={cn(
        classes,
        'group',
        variant === 'side' && 'hover:bg-sp-gray-600/25',
      )}
    >
      <RoundedButtonDiv icon={icon} className={buttonClasses} />
    </PictureLink>
  ) : (
    <div
      role="link"
      aria-label={label}
      aria-disabled="true"
      className={cn(classes, 'cursor-not-allowed')}
    >
      <RoundedButtonDiv
        icon={icon}
        className={cn(buttonClasses, 'opacity-50 pointer-events-none')}
      />
    </div>
  );
};

// Hidden beside the card until a drag brings it in, as it will look once open.
const NeighbourCard = ({
  address,
  ref,
}: {
  address: PictureAddress | null;
  ref: Ref<HTMLDivElement>;
}) => (
  // Starts off screen, so it does not count as seen before the first drag
  <div ref={ref} className="absolute left-full">
    {address && (
      <BlockElement className="overflow-hidden">
        <PictureModalPage pictureKey={pictureKey(address)} />
      </BlockElement>
    )}
  </div>
);

// Rendered over the page while the URL points to a picture the router did not render.
const PictureModal = () => {
  const { key, prev, next, isInList, goToOrigin } = usePictureModal();

  const prevHref = prev && pictureHref(prev);
  const nextHref = next && next !== 'loading' ? pictureHref(next) : null;

  const swipe = usePictureSwipe(key, prevHref, nextHref);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Arrow keys move the caret in the comment form instead
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input, textarea, [contenteditable="true"]')
      )
        return;
      if (key === null) return;
      if (e.key === 'ArrowLeft' && prevHref) openPicture(prevHref);
      else if (e.key === 'ArrowRight' && nextHref) openPicture(nextHref);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, prevHref, nextHref]);

  if (key === null) return null;

  const controls = (
    <>
      <RoundedButton
        onClick={goToOrigin}
        icon={faClose}
        aria-label="Close"
        className="hidden md:block fixed top-3 z-20 right-[calc(1rem+var(--scrollbar-width,0px))]"
      />
      {isInList && (
        <>
          <PictureArrow
            href={prevHref}
            icon={faArrowLeft}
            label="Previous picture"
            variant="side"
            className={prevArrowClasses}
          />
          <PictureArrow
            href={nextHref}
            icon={faArrowRight}
            label="Next picture"
            variant="side"
            className={nextArrowClasses}
          />
        </>
      )}
      {/* Mobile controls stay in reach of the thumb while scrolling */}
      <BlockElement
        bgVariant="glass"
        className="md:hidden fixed z-20 left-1/2 -translate-x-1/2 bottom-[calc(1rem+env(safe-area-inset-bottom))] flex items-center gap-2 p-1.5 rounded-full shadow-lg"
      >
        {isInList && (
          <PictureArrow
            href={prevHref}
            icon={faArrowLeft}
            label="Previous picture"
            variant="bar"
          />
        )}
        <RoundedButton
          onClick={goToOrigin}
          icon={faClose}
          aria-label="Close"
          className={barButtonClasses}
        />
        {isInList && (
          <PictureArrow
            href={nextHref}
            icon={faArrowRight}
            label="Next picture"
            variant="bar"
          />
        )}
      </BlockElement>
    </>
  );

  const neighbours = swipe.showsNeighbours && isInList && (
    <div
      ref={swipe.layerRef}
      className="fixed inset-0 z-10 overflow-hidden pointer-events-none invisible"
      aria-hidden="true"
      inert
    >
      <NeighbourCard address={prev} ref={swipe.prevRef} />
      <NeighbourCard
        address={next === 'loading' ? null : next}
        ref={swipe.nextRef}
      />
    </div>
  );

  return (
    <Modal
      isOpen
      onClose={goToOrigin}
      isPicture
      label="Picture viewer"
      beside={
        <>
          {neighbours}
          {controls}
        </>
      }
      swipeHandlers={swipe.cardProps}
    >
      <PictureModalPage pictureKey={key} />
    </Modal>
  );
};

export default PictureModal;
