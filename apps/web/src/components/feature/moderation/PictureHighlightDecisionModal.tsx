import { pgFullPicture } from '@/types/data/pgPicture';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import FormMessage from '@/components/common/FormMessage';
import { getPictureTitle } from '@simpictures/shared';
import { faCheck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Dispatch, SetStateAction, useState } from 'react';

const PictureHighlightDecisionModal = ({
  isOpen,
  setIsOpen,
  data,
  decision,
  onSuccess,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: pgFullPicture;
  decision: 'highlighted' | 'declined';
  onSuccess?: () => void;
}) => {
  const [inProgress, setInProgress] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title =
    decision === 'highlighted' ? 'Confirm Highlight' : 'Confirm Decline';
  const description =
    decision === 'highlighted'
      ? `This will highlight "${getPictureTitle(data)}" and notify the author. This cannot be undone from here.`
      : `This will decline the highlight suggestion for "${getPictureTitle(data)}".`;

  const handleConfirm = async () => {
    setInProgress(true);
    setError(null);
    const res = await fetch(`/api/v1/pictures/${data.id}/highlight-decide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    const response = await res.json();

    if (!res.ok) {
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
          variant="red"
        />
        <Button
          text={decision === 'highlighted' ? 'Highlight' : 'Decline'}
          icon={faCheck}
          onClick={handleConfirm}
          variant="green"
        />
      </div>
      {error && <FormMessage>{error}</FormMessage>}
    </Modal>
  );
};

export default PictureHighlightDecisionModal;
