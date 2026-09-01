'use client';

import type { ApiResponse } from '@/types/response';
import type { HistogramBins } from '@/lib/utils/histogram';
import { useEffect, useState } from 'react';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import WarningBlock from '@/components/common/WarningBlock';
import PictureHistogram from './PictureHistogram';

type HistogramResult = { bins: HistogramBins } | { error: string };

/** Inline histogram shown under the picture toolbar, fetched on first open. */
const PictureHistogramPanel = ({ pictureId }: { pictureId: number }) => {
  const [result, setResult] = useState<HistogramResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/v1/pictures/${pictureId}/histogram`)
      .then(async (res) => {
        const body: ApiResponse<{ histogram: HistogramBins }> =
          await res.json();
        if (cancelled) return;
        if (!res.ok || !body.data) {
          setResult({
            error: body.message ?? 'Failed to load the histogram.',
          });
        } else {
          setResult({ bins: body.data.histogram });
        }
      })
      .catch(() => {
        if (!cancelled) setResult({ error: 'Unexpected error.' });
      });

    return () => {
      cancelled = true;
    };
  }, [pictureId]);

  if (result === null) {
    return (
      <div className="flex justify-center py-8">
        <LoadingAnimationCircle />
      </div>
    );
  }

  if ('error' in result) {
    return <WarningBlock variation="error">{result.error}</WarningBlock>;
  }

  return <PictureHistogram bins={result.bins} />;
};

export default PictureHistogramPanel;
