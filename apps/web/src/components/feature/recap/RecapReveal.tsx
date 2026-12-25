'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

// Longer than the animations
const SEEN_AFTER_MS = 1000;

/*
 * Holds the animations inside back until the block scrolls into view. They
 * play once, but again if content loading above pushed the block away early.
 */
const RecapReveal = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isWaiting, setIsWaiting] = useState(false);

  useEffect(() => {
    if (!ref.current) return;

    let seenTimeout: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver((entries) => {
      const { isIntersecting, boundingClientRect } =
        entries[entries.length - 1];
      const isBelow = !isIntersecting && boundingClientRect.top > 0;
      setIsWaiting(isBelow);
      clearTimeout(seenTimeout);
      if (!isBelow) {
        seenTimeout = setTimeout(() => observer.disconnect(), SEEN_AFTER_MS);
      }
    });

    observer.observe(ref.current);

    return () => {
      clearTimeout(seenTimeout);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-waiting={isWaiting ? '' : undefined}
      className={className}
    >
      {children}
    </div>
  );
};

export default RecapReveal;
