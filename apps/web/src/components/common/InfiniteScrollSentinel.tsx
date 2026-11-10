import type { RefObject } from 'react';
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
  className,
}: {
  sentinelRef: RefObject<HTMLDivElement | null>;
  isFetching: boolean;
  isPaused: boolean;
  onFetchMore: () => void;
  className?: string;
}) => (
  <div
    ref={sentinelRef}
    className={cn('flex items-center justify-center', className)}
  >
    {isFetching && <LoadingAnimationCircle />}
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
