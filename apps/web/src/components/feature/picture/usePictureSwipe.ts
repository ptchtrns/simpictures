'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { useSwipeable } from 'react-swipeable';
import { openPicture } from './pictureHistory';
import type { PictureKey } from './pictureQueries';

// Share of the width a drag has to pass to move on, unless it is a flick.
const COMMIT_RATIO = 0.25;
const FLICK_VELOCITY = 0.5;
const FLICK_MIN_DISTANCE = 40;
// The drag gives way less at the ends of the list.
const EDGE_RESISTANCE = 0.3;
// Least space between the card and its neighbours.
const MIN_GAP = 16;
const SLIDE_MS = 220;
const SLIDE = `transform ${SLIDE_MS}ms ease-out`;
const SPRING_BACK_MS = 300;
const SPRING_BACK = `transform ${SPRING_BACK_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1)`;
const HINT_DISTANCE = 40;
const HINT_MS = 300;
const HINT_STORAGE_KEY = 'picture_swipe_hint';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const coarsePointerQuery = '(pointer: coarse)';

const subscribeToPointer = (onChange: () => void) => {
  const query = window.matchMedia(coarsePointerQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Only touch devices swipe, so only they render the neighbours. */
const useIsCoarsePointer = () =>
  useSyncExternalStore(
    subscribeToPointer,
    () => window.matchMedia(coarsePointerQuery).matches,
    () => false,
  );

/**
 * Moves the card with a horizontal drag, with its neighbours sliding in beside
 * it, and opens the neighbour once the drag is let go far enough. Vertical
 * drags are left to the page scroll.
 */
export function usePictureSwipe(
  pictureKey: PictureKey | null,
  prevHref: string | null,
  nextHref: string | null,
) {
  const showsNeighbours = useIsCoarsePointer();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const prevRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLDivElement>(null);
  const axis = useRef<'x' | 'y' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Distance from the card to a neighbour, the card width plus the gap
  const step = useRef(0);
  // Set while the card slides away, until the next picture is rendered
  const isLeaving = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Styles are set directly, so a drag does not re-render the pictures.
  const move = (x: number, transition = '') => {
    const items = [
      [cardRef.current, 0],
      [prevRef.current, -step.current],
      [nextRef.current, step.current],
    ] as const;
    for (const [el, offset] of items) {
      if (!el) continue;
      el.style.transition = transition;
      el.style.transform = x + offset ? `translateX(${x + offset}px)` : '';
    }
  };

  // Lines the neighbours up beside the card, where it is when not moved.
  const showNeighbourCards = () => {
    const card = cardRef.current;
    const layer = layerRef.current;
    if (!card || !layer) return;
    const rect = card.getBoundingClientRect();
    const shift = new DOMMatrixReadOnly(getComputedStyle(card).transform).m41;
    const left = rect.left - shift;
    step.current = rect.width + Math.max(left, MIN_GAP);
    for (const el of [prevRef.current, nextRef.current]) {
      if (!el) continue;
      el.style.top = `${rect.top}px`;
      el.style.left = `${left}px`;
      el.style.width = `${rect.width}px`;
    }
    layer.style.visibility = 'visible';
  };

  const hideNeighbourCards = () => {
    if (layerRef.current) layerRef.current.style.visibility = '';
  };

  const springBack = () => {
    move(0, SPRING_BACK);
    clearTimeout(timer.current);
    timer.current = setTimeout(hideNeighbourCards, SPRING_BACK_MS);
  };

  // The card is back in place once it shows the next picture, before paint.
  // Also stops the opening when the modal is closed during the slide.
  useLayoutEffect(() => {
    if (!isLeaving.current) return;
    isLeaving.current = false;
    clearTimeout(timer.current);
    move(0);
    hideNeighbourCards();
    // Only the picture change matters, the rest are refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pictureKey]);

  // Side the card leaves to, -1 for left
  const leave = (side: number, href: string) => {
    if (prefersReducedMotion()) {
      move(0);
      hideNeighbourCards();
      openPicture(href);
      return;
    }
    // The neighbour lands where the card was, then the card takes its place
    isLeaving.current = true;
    move(side * step.current, SLIDE);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => openPicture(href), SLIDE_MS);
  };

  const handlers = useSwipeable({
    onSwipeStart: ({ absX, absY, event }) => {
      // Dragging in a text field selects text instead
      const inField =
        event.target instanceof Element &&
        event.target.closest('input, textarea, [contenteditable="true"]');
      axis.current = !isLeaving.current && !inField && absX > absY ? 'x' : 'y';
      if (axis.current !== 'x') return;
      clearTimeout(timer.current);
      showNeighbourCards();
    },
    onSwiping: ({ deltaX }) => {
      if (axis.current !== 'x') return;
      const href = deltaX < 0 ? nextHref : prevHref;
      move(href ? deltaX : deltaX * EDGE_RESISTANCE);
    },
    onSwiped: ({ deltaX, absX, velocity }) => {
      if (axis.current !== 'x') return;
      axis.current = null;
      const href = deltaX < 0 ? nextHref : prevHref;
      const width = cardRef.current?.offsetWidth ?? 0;
      const isFar =
        absX > width * COMMIT_RATIO ||
        (velocity > FLICK_VELOCITY && absX > FLICK_MIN_DISTANCE);
      if (!href || !isFar) {
        springBack();
        return;
      }
      leave(Math.sign(deltaX), href);
    },
    trackMouse: false,
  });

  // One-time nudge on touch devices shows the next picture is a drag away.
  const hasNext = nextHref !== null;
  useEffect(() => {
    if (!hasNext || !showsNeighbours || prefersReducedMotion()) return;
    if (localStorage.getItem(HINT_STORAGE_KEY)) return;
    localStorage.setItem(HINT_STORAGE_KEY, '1');
    timer.current = setTimeout(() => {
      showNeighbourCards();
      move(-HINT_DISTANCE, `transform ${HINT_MS}ms ease-out`);
      timer.current = setTimeout(springBack, HINT_MS + 150);
    }, 500);
    // Runs once per device, the rest are refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNext, showsNeighbours]);

  const { ref: swipeRef, ...swipeHandlers } = handlers;
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      cardRef.current = el;
      swipeRef(el);
    },
    [swipeRef],
  );

  // Touch events are cancelled e.g. by a system gesture, the drag never ends
  const onTouchCancel = () => {
    if (axis.current !== 'x') return;
    axis.current = null;
    springBack();
  };

  return {
    cardProps: { ref, onTouchCancel, ...swipeHandlers },
    showsNeighbours,
    layerRef,
    prevRef,
    nextRef,
  };
}
