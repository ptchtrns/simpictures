'use client';

import type { PictureRow } from '@/db/queries/pictures';
import type { ApiResponse } from '@/types/response';
import type { HistogramBins } from '@/lib/utils/histogram';
import { Dispatch, SetStateAction, useEffect, useState } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import WarningBlock from '@/components/common/WarningBlock';
import PictureHistogram from './PictureHistogram';

type HistogramResult = {
  id: number;
} & ({ bins: HistogramBins } | { error: string });

const PictureHistogramModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: PictureRow;
}) => {
  const [result, setResult] = useState<HistogramResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    fetch(`/api/v1/pictures/${data.id}/histogram`)
      .then(async (res) => {
        const body: ApiResponse<{ histogram: HistogramBins }> =
          await res.json();
        if (cancelled) return;
        if (!res.ok || !body.data) {
          setResult({
            id: data.id,
            error: body.message ?? 'Failed to load the histogram.',
          });
        } else {
          setResult({ id: data.id, bins: body.data.histogram });
        }
      })
      .catch(() => {
        if (!cancelled) setResult({ id: data.id, error: 'Unexpected error.' });
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, data.id]);

  // A result carries the picture it came from, so a stale one from an earlier
  // picture is never shown while the next one is still loading.
  const current = result?.id === data.id ? result : null;

  return (
    <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} label="Histogram">
      <h2>Histogram</h2>
      <p className="mt-2 mb-6">
        Tonal distribution of the picture, measured from the full-size file.
      </p>
      {isOpen && current === null && (
        <div className="flex justify-center py-16">
          <LoadingAnimationCircle />
        </div>
      )}
      {isOpen && current && 'error' in current && (
        <WarningBlock variation="error">{current.error}</WarningBlock>
      )}
      {isOpen && current && 'bins' in current && (
        <PictureHistogram bins={current.bins} />
      )}
      <Button
        text="Ok"
        icon={faCheck}
        onClick={() => setIsOpen(false)}
        variant="blue"
        className="mt-4"
      />
    </Modal>
  );
};

export default PictureHistogramModal;
