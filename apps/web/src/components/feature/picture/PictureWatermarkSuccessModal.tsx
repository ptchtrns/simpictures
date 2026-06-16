'use client';

import Modal from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { Dispatch, SetStateAction } from 'react';

const PictureWatermarkSuccessModal = ({
  isOpen,
  setIsOpen,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      closeOnBackgroundClick
      label="Watermark Queued"
    >
      <h2 className="text-lg font-bold mb-2">Watermark queued</h2>
      <p className="text-sp-gray-500 dark:text-sp-gray-400 mb-6">
        Your watermark has been submitted and will be applied to the image
        shortly.
      </p>
      <div className="flex justify-end">
        <Button
          text="Got it"
          icon={faCheck}
          variant="green"
          onClick={() => setIsOpen(false)}
        />
      </div>
    </Modal>
  );
};

export default PictureWatermarkSuccessModal;
