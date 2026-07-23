import { pgFullPicture } from '@/types/data/pgPicture';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import Textarea from '@/components/common/Textarea';
import { faCheck, faStar, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Dispatch, SetStateAction, useState } from 'react';

const PictureSubmitHighlightModal = ({
  isOpen,
  setIsOpen,
  data,
  vote = 'for',
  title,
  description,
  placeholder,
  requireMessage = false,
  onSuccess,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: pgFullPicture;
  vote?: 'for' | 'against';
  title?: string;
  description?: string;
  placeholder?: string;
  requireMessage?: boolean;
  onSuccess?: () => void;
}) => {
  const [message, setMessage] = useState('');
  const [inProgress, setInProgress] = useState(false);

  const resolvedTitle = title ?? (vote === 'for' ? 'Vote For' : 'Vote Against');
  const resolvedDescription =
    description ??
    (vote === 'for'
      ? 'Cast your vote in favour of highlighting this picture.'
      : 'Cast your vote against highlighting this picture.');
  const resolvedPlaceholder =
    placeholder ??
    (vote === 'for'
      ? 'Why should this picture be highlighted?'
      : "Why shouldn't this picture be highlighted?");

  const handleSubmit = async () => {
    setInProgress(true);
    try {
      const res = await fetch(`/api/v1/pictures/${data.id}/highlight-vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vote, message: message.trim() || undefined }),
      });
      if (res.ok) {
        setIsOpen(false);
        setMessage('');
        onSuccess?.();
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
    setInProgress(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      closeOnBackgroundClick={false}
      label={resolvedTitle}
    >
      {inProgress && (
        <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
          <LoadingAnimationCircle />
        </div>
      )}
      <h2>{resolvedTitle}</h2>
      <p className="mt-1 mb-4 text-sp-gray-500 dark:text-sp-gray-400">
        {resolvedDescription}
      </p>
      <Textarea
        icon={faStar}
        id="submit-highlight-message"
        name="message"
        rows={4}
        placeholder={resolvedPlaceholder}
        onChange={(e) => setMessage(e.target.value)}
      />
      <div className="flex justify-end gap-4 mt-4">
        <Button
          text="Cancel"
          icon={faXmark}
          onClick={() => {
            setIsOpen(false);
            setMessage('');
          }}
          variant="red"
        />
        <Button
          text="Submit"
          icon={faCheck}
          onClick={handleSubmit}
          variant="green"
          disabled={requireMessage && !message.trim()}
        />
      </div>
    </Modal>
  );
};

export default PictureSubmitHighlightModal;
