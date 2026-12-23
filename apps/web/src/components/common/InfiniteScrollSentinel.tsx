import type { RefObject } from 'react';
import Link from 'next/link';
import { faPlay } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { cn } from '@/lib/utils/cn';

// Placed after a list, fetches the next page when scrolled into view
const InfiniteScrollSentinel = ({
  sentinelRef,
  isFetching,
  isPaused,
  onFetchMore,
  nextPageHref,
  className,
}: {
  sentinelRef: RefObject<HTMLDivElement | null>;
  isFetching: boolean;
  isPaused: boolean;
  onFetchMore: () => void;
  // Next page for crawlers and visitors without JavaScript
  nextPageHref?: string;
  className?: string;
}) => (
  <div
    ref={sentinelRef}
    className={cn('flex items-center justify-center', className)}
  >
    {isFetching && <LoadingAnimationCircle />}
    {nextPageHref && !isPaused && !isFetching && (
      <Link href={nextPageHref} prefetch={false} className="link-underline">
        Next page
      </Link>
    )}
    {isPaused && !isFetching && (
      <Button
        icon={faPlay}
        variant="blue"
        text="Fetch more"
        onClick={onFetchMore}
      />
    )}
  </div>
);

export default InfiniteScrollSentinel;
