import type { PictureRow } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import Textarea from '@/components/common/Textarea';
import { faCheck, faStar, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Dispatch, SetStateAction } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import FormMessage from '@/components/common/FormMessage';

type FormValues = { message: string };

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
  data: PictureRow;
  vote?: 'for' | 'against';
  title?: string;
  description?: string;
  placeholder?: string;
  requireMessage?: boolean;
  onSuccess?: () => void;
}) => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ defaultValues: { message: '' } });
  const router = useRouter();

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

  const onSubmit = async (formData: FormValues) => {
    const res = await fetch(`/api/v1/pictures/${data.id}/highlight-vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vote,
        message: formData.message.trim() || undefined,
      }),
    });
    const response = await res.json();

    if (!res.ok) {
      setError('root', { type: 'server', message: response.message });
      return;
    }

    setIsOpen(false);
    reset();
    // Re-renders the moderation layout, whose unvoted highlights dot may clear
    router.refresh();
    onSuccess?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      closeOnBackgroundClick={false}
      label={resolvedTitle}
    >
      {isSubmitting && (
        <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
          <LoadingAnimationCircle />
        </div>
      )}
      <h2>{resolvedTitle}</h2>
      <p className="mt-1 mb-4 text-sp-gray-500 dark:text-sp-gray-400">
        {resolvedDescription}
      </p>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Textarea
          icon={faStar}
          id="submit-highlight-message"
          rows={4}
          placeholder={resolvedPlaceholder}
          required={requireMessage}
          label="Highlight reason"
          message={errors.message?.message}
          {...register('message', {
            validate: (value) =>
              !requireMessage || value.trim() ? true : 'A message is required',
          })}
        />
        <div className="flex justify-end gap-4 mt-4">
          <Button
            text="Cancel"
            icon={faXmark}
            disabled={isSubmitting}
            onClick={() => {
              setIsOpen(false);
              reset();
            }}
            variant="red"
          />
          <Button
            text="Submit"
            icon={faCheck}
            variant="green"
            submit
            disabled={isSubmitting}
          />
        </div>
        {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
      </form>
    </Modal>
  );
};

export default PictureSubmitHighlightModal;
