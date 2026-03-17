import { useEffect, useRef } from 'react';

export const useInfiniteScroll = (
  callback: () => void,
  hasNextPage: boolean,
  isFetchingNextPage: boolean,
) => {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          callback();
        }
      },
      { threshold: 0.1, rootMargin: '200px' }, // Trigger 200px before reaching the element
    );

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [callback, hasNextPage, isFetchingNextPage]);

  return sentinelRef;
};
