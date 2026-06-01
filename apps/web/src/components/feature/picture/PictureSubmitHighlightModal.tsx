import { pgFullPicture } from '@/app/types/data/pgPicture';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import Textarea from '@/components/common/Textarea';
import { faCheck, faStar, faXmark } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import { Dispatch, SetStateAction, useState } from 'react';

const PictureSubmitHighlightModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: pgFullPicture;
}) => {
  const [message, setMessage] = useState('');
  const [inProgress, setInProgress] = useState(false);

  const handleSubmit = async () => {
    setInProgress(true);
    try {
      await axios.post(`/api/v1/pictures/${data.id}/highlight-request`, {
        message,
      });
      setIsOpen(false);
      setMessage('');
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        console.error(
          'Error submitting highlight request:',
          error.response.data.error,
        );
      } else {
        console.error('Unexpected error:', error);
      }
    }
    setInProgress(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      closeOnBackgroundClick={false}
      label="Submit Highlight"
    >
      {inProgress && (
        <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
          <LoadingAnimationCircle />
        </div>
      )}
      <h2>Submit Highlight</h2>
      <p className="mt-1 mb-4 text-sp-gray-500 dark:text-sp-gray-400">
        Suggest this picture for highlighting.
      </p>
      <Textarea
        icon={faStar}
        id="submit-highlight-message"
        name="message"
        rows={4}
        placeholder="Why should this picture be highlighted?"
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
          disabled={!message.trim()}
        />
      </div>
    </Modal>
  );
};

export default PictureSubmitHighlightModal;
