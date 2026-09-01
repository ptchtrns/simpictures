import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import FormMessage from '@/components/common/FormMessage';
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Dispatch, SetStateAction, useState } from 'react';
import type { PictureEntryData } from './usePictureDetails';

const SubmissionRemoveModal = ({
  isOpen,
  setIsOpen,
  data,
  fromQueueOnly,
  onSuccess,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: PictureEntryData;
  fromQueueOnly: boolean;
  onSuccess?: () => void;
}) => {
  const [inProgress, setInProgress] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title = fromQueueOnly ? 'Remove from queue' : 'Remove submission';
  const description = fromQueueOnly
    ? 'This will remove your submission from the screening queue, and you will have to resubmit this again.'
    : 'This will remove this submission completely with all its data. This cannot be undone.';

  const handleConfirm = async () => {
    setInProgress(true);
    setError(null);
    const res = fromQueueOnly
      ? await fetch(`/api/v1/pictures/${data.id}/remove-from-queue`, {
          method: 'POST',
        })
      : await fetch(`/api/v1/pictures/${data.id}/remove`, {
          method: 'DELETE',
        });

    if (!res.ok) {
      const response = await res.json();
      setError(response.message);
      setInProgress(false);
      return;
    }

    setIsOpen(false);
    onSuccess?.();
    setInProgress(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      closeOnBackgroundClick={false}
      label={title}
    >
      {inProgress && (
        <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
          <LoadingAnimationCircle />
        </div>
      )}
      <h2>{title}</h2>
      <p className="mt-1 mb-4 text-sp-gray-500 dark:text-sp-gray-400">
        {description}
      </p>
      <div className="flex justify-end gap-4 mt-4">
        <Button
          text="Cancel"
          icon={faXmark}
          onClick={() => {
            setIsOpen(false);
            setError(null);
          }}
          variant="neutral"
        />
        <Button
          text="Remove"
          icon={faCheck}
          onClick={handleConfirm}
          variant="red"
        />
      </div>
      {error && <FormMessage>{error}</FormMessage>}
    </Modal>
  );
};

export default SubmissionRemoveModal;
