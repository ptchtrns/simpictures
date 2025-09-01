import { useEffect, useRef } from "react";

interface UseDoubleClickOptions<T extends HTMLElement> {
  onSingleClick?: (e: MouseEvent | TouchEvent) => void;
  onDoubleClick?: (e: MouseEvent | TouchEvent) => void;
  ref: React.RefObject<T | null>;
  latency?: number;
  moveThreshold?: number; // how much finger can move before we cancel tap
}

export function useDoubleClick<T extends HTMLElement>({
  onSingleClick,
  onDoubleClick,
  ref,
  latency = 250,
  moveThreshold = 10, // px
}: UseDoubleClickOptions<T>) {
  const clickTimeout = useRef<NodeJS.Timeout | null>(null);
  const lastTapTime = useRef<number>(0);
  const lastTouchTime = useRef<number>(0);

  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const touchMoved = useRef<boolean>(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleClick = (e: MouseEvent) => {
      const now = Date.now();

      // Ignore synthetic clicks from touch
      if (now - lastTouchTime.current < 500) return;

      if (now - lastTapTime.current < latency) {
        if (clickTimeout.current) {
          clearTimeout(clickTimeout.current);
          clickTimeout.current = null;
        }
        lastTapTime.current = 0;
        onDoubleClick?.(e);
      } else {
        lastTapTime.current = now;
        if (clickTimeout.current) clearTimeout(clickTimeout.current);
        clickTimeout.current = setTimeout(() => {
          onSingleClick?.(e);
          clickTimeout.current = null;
          lastTapTime.current = 0;
        }, latency);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      touchStartX.current = touch.clientX;
      touchStartY.current = touch.clientY;
      touchMoved.current = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      const dx = Math.abs(touch.clientX - touchStartX.current);
      const dy = Math.abs(touch.clientY - touchStartY.current);
      if (dx > moveThreshold || dy > moveThreshold) {
        touchMoved.current = true;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const now = Date.now();
      lastTouchTime.current = now;

      if (touchMoved.current) {
        return; // Ignore if it was actually a scroll
      }

      if (now - lastTapTime.current < latency) {
        if (clickTimeout.current) {
          clearTimeout(clickTimeout.current);
          clickTimeout.current = null;
        }
        lastTapTime.current = 0;
        onDoubleClick?.(e);
      } else {
        lastTapTime.current = now;
        if (clickTimeout.current) clearTimeout(clickTimeout.current);
        clickTimeout.current = setTimeout(() => {
          onSingleClick?.(e);
          clickTimeout.current = null;
          lastTapTime.current = 0;
        }, latency);
      }
    };

    element.addEventListener("click", handleClick);
    element.addEventListener("touchstart", handleTouchStart);
    element.addEventListener("touchmove", handleTouchMove);
    element.addEventListener("touchend", handleTouchEnd);

    return () => {
      element.removeEventListener("click", handleClick);
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      if (clickTimeout.current) clearTimeout(clickTimeout.current);
    };
  }, [ref, latency, moveThreshold, onSingleClick, onDoubleClick]);
}
