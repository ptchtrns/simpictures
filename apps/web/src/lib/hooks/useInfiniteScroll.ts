import { useCallback, useEffect, useRef, useState } from 'react';

export const useInfiniteScroll = (
  callback: () => void,
  hasNextPage: boolean,
  isFetchingNextPage: boolean,
  pauseAfter = 4,
) => {
  const [fetchCount, setFetchCount] = useState(0);
  const isPaused = fetchCount >= pauseAfter;

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const wrappedCallback = useCallback(() => {
    setFetchCount((c) => c + 1);
    callback();
  }, [callback]);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || isPaused) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          wrappedCallback();
        }
      },
      { threshold: 0.1, rootMargin: '200px' },
    );

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [wrappedCallback, hasNextPage, isFetchingNextPage, isPaused]);

  const resume = useCallback(() => {
    setFetchCount(0);
    callback();
  }, [callback]);

  return { sentinelRef, isPaused, resume };
};
