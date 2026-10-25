import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Polls while something is processing. `refresh` defaults to re-rendering the
 * server components, pass one when the data lives in the query cache instead.
 */
export function useProcessingRefresh(
  isProcessing: boolean,
  refresh?: () => void,
  interval = 2000,
) {
  const router = useRouter();
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  });

  useEffect(() => {
    if (!isProcessing) return;

    let id: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (id !== null) return;
      id = setInterval(() => {
        if (refreshRef.current) refreshRef.current();
        else router.refresh();
      }, interval);
    };

    const stop = () => {
      if (id === null) return;
      clearInterval(id);
      id = null;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };

    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isProcessing, interval, router]);
}
