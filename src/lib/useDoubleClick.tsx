import { useEffect, useRef } from "react";

interface UseDoubleClickOptions<T extends HTMLElement> {
  onSingleClick?: (e: MouseEvent | TouchEvent) => void;
  onDoubleClick?: (e: MouseEvent | TouchEvent) => void;
  ref: React.RefObject<T | null>;
  latency?: number;
}

export function useDoubleClick<T extends HTMLElement>({
  onSingleClick,
  onDoubleClick,
  ref,
  latency = 250,
}: UseDoubleClickOptions<T>) {
  const clickTimeout = useRef<NodeJS.Timeout | null>(null);
  const lastTapTime = useRef<number>(0);
  const lastTouchTime = useRef<number>(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const handleEvent = (e: MouseEvent | TouchEvent) => {
      const now = Date.now();

      // Ignore click events immediately after touch
      if (e.type === "click" && now - lastTouchTime.current < 500) {
        return;
      }

      if (e.type === "touchend") {
        lastTouchTime.current = now;
      }

      if (now - lastTapTime.current < latency) {
        // Double click/tap detected
        if (clickTimeout.current) {
          clearTimeout(clickTimeout.current);
          clickTimeout.current = null;
        }
        lastTapTime.current = 0;
        onDoubleClick?.(e);
      } else {
        // Start single-click/tap timer
        lastTapTime.current = now;
        if (clickTimeout.current) clearTimeout(clickTimeout.current);

        clickTimeout.current = setTimeout(() => {
          onSingleClick?.(e);
          clickTimeout.current = null;
          lastTapTime.current = 0;
        }, latency);
      }
    };

    element.addEventListener("click", handleEvent);
    element.addEventListener("touchend", handleEvent);

    return () => {
      element.removeEventListener("click", handleEvent);
      element.removeEventListener("touchend", handleEvent);
      if (clickTimeout.current) clearTimeout(clickTimeout.current);
    };
  }, [ref, latency, onSingleClick, onDoubleClick]);
}
