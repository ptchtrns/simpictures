import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function useProcessingRefresh(isProcessing: boolean, interval = 2000) {
  const router = useRouter();

  useEffect(() => {
    if (!isProcessing) return;

    let id: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (id !== null) return;
      id = setInterval(() => router.refresh(), interval);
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
