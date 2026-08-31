'use client';

import type { PictureRow } from '@/db/queries/pictures';
import { Dispatch, SetStateAction } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { generatePictureUrl } from '@simpictures/shared';
import { Button } from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import PictureHistogram from './PictureHistogram';

const PictureHistogramModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: PictureRow;
}) => {
  return (
    <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} label="Histogram">
      <h2>Histogram</h2>
      <p className="mt-2 mb-6">
        Tonal distribution of the picture, measured from the full-size file.
      </p>
      {/* Mounted only while open so the full-size file is fetched on demand */}
      {isOpen && (
        <PictureHistogram
          src={generatePictureUrl(data.storageVersion, data.image, 'full')}
        />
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
