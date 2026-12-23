'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  faCheck,
  faFlag,
  faPenToSquare,
  faScaleBalanced,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { Button } from '@/components/common/Button';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Modal from '@/components/common/Modal';
import Radio from '@/components/common/Radio';
import Textarea from '@/components/common/Textarea';
import FormMessage from '@/components/common/FormMessage';
import { ThemedLink } from '@/components/common/ThemedLink';
import {
  REPORT_MESSAGE_MAX,
  type ReportKind,
  type ReportTargetType,
} from '@/schemas/report.schema';

type FormValues = { message: string };

const TARGET_NOUNS: Record<ReportTargetType, string> = {
  picture: 'picture',
  comment: 'comment',
  user: 'profile',
  addon: 'addon',
  airline: 'airline',
  developer: 'developer',
};

/*
 * "Report" files a guidelines violation, "Request a change" an edit request
 * or, when allowDeletion is set, a deletion request, and "Appeal" a rejection
 * appeal. All are reports internally and are handled on the moderation
 * reports page.
 */
const ReportModal = ({
  isOpen,
  onClose,
  mode,
  targetType,
  targetId,
  allowDeletion = false,
  onSent,
}: {
  isOpen: boolean;
  onClose: () => void;
  mode: 'report' | 'request' | 'appeal';
  targetType: ReportTargetType;
  targetId: number;
  allowDeletion?: boolean;
  onSent?: () => void;
}) => {
  const [requestKind, setRequestKind] = useState<ReportKind>('edit_request');
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ defaultValues: { message: '' } });

  const kind: ReportKind =
    mode === 'report'
      ? 'guidelines_violation'
      : mode === 'appeal'
        ? 'rejection_appeal'
        : requestKind;
  const noun = TARGET_NOUNS[targetType];
  const title =
    mode === 'report'
      ? 'Report'
      : mode === 'appeal'
        ? 'Appeal the rejection'
        : 'Request a change';

  const close = () => {
    onClose();
    setSent(false);
    setRequestKind('edit_request');
    reset();
  };

  const onSubmit = async (formData: FormValues) => {
    const res = await fetch('/api/v1/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind,
        targetType,
        targetId,
        message: formData.message.trim(),
      }),
    });

    if (!res.ok) {
      const response = await res.json();
      setError('root', { type: 'server', message: response.message });
      return;
    }

    setSent(true);
    onSent?.();
  };

  const description =
    kind === 'guidelines_violation' ? (
      <>
        Tell us how this {noun} goes against the{' '}
        <ThemedLink href="/docs/guidelines">Guidelines</ThemedLink>. An admin
        will review your report.
      </>
    ) : kind === 'edit_request' ? (
      `Describe what should be changed on this ${noun} and why. An admin will review your request.`
    ) : kind === 'rejection_appeal' ? (
      'Tell us why the rejection should be reconsidered. An admin will review the picture again. A picture can be appealed only once, so include everything you want us to know.'
    ) : (
      'Ask us to delete this picture and tell us why. Once an admin approves the request, the picture is deleted for good.'
    );

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      isNarrow
      closeOnBackgroundClick={false}
      label={title}
    >
      {isSubmitting && (
        <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
          <LoadingAnimationCircle />
        </div>
      )}
      <h2>{title}</h2>
      {sent ? (
        <>
          <p className="mt-1 mb-4">
            {mode === 'appeal'
              ? 'Thank you, your appeal has been sent. You will get a notification once an admin has decided on it.'
              : `Thank you, your ${mode === 'report' ? 'report' : 'request'} has been sent. You will get a notification once an admin resolves it.`}
          </p>
          <div className="flex justify-end">
            <Button text="Ok" icon={faCheck} variant="green" onClick={close} />
          </div>
        </>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          {mode === 'request' && allowDeletion && (
            <fieldset className="flex flex-col gap-2 mt-3">
              <legend className="sr-only">Change type</legend>
              <Radio
                id="report-kind-edit"
                name="report-kind"
                text="Edit the picture"
                value="edit_request"
                checked={requestKind === 'edit_request'}
                onChange={(checked) =>
                  checked && setRequestKind('edit_request')
                }
              />
              <Radio
                id="report-kind-deletion"
                name="report-kind"
                text="Delete the picture"
                value="deletion_request"
                checked={requestKind === 'deletion_request'}
                onChange={(checked) =>
                  checked && setRequestKind('deletion_request')
                }
              />
            </fieldset>
          )}
          <p className="mt-3 mb-4 text-sp-gray-500 dark:text-sp-gray-400">
            {description}
          </p>
          <Textarea
            icon={
              mode === 'report'
                ? faFlag
                : mode === 'appeal'
                  ? faScaleBalanced
                  : faPenToSquare
            }
            id="report-message"
            rows={5}
            maxLength={REPORT_MESSAGE_MAX}
            withCount
            placeholder={
              kind === 'guidelines_violation'
                ? 'What is wrong?'
                : kind === 'edit_request'
                  ? 'What should be changed?'
                  : kind === 'rejection_appeal'
                    ? 'Why should the picture be accepted?'
                    : 'Why should it be deleted?'
            }
            required
            label="Message"
            message={errors.message?.message}
            {...register('message', {
              validate: (value) =>
                value.trim().length >= 10
                  ? true
                  : 'Message should be at least 10 characters long',
            })}
          />
          <div className="flex justify-end gap-4 mt-4">
            <Button
              text="Cancel"
              icon={faXmark}
              disabled={isSubmitting}
              onClick={close}
              variant="red"
            />
            <Button
              text="Send"
              icon={faCheck}
              variant="green"
              submit
              disabled={isSubmitting}
            />
          </div>
          {errors.root && (
            <FormMessage className="mt-2">{errors.root.message}</FormMessage>
          )}
        </form>
      )}
    </Modal>
  );
};

export default ReportModal;
