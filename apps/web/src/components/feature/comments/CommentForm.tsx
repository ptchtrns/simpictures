'use client';

import { faPaperPlane, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
type CommentPayload = {
  comment: string;
  pictureId: number;
  replyId?: number | null;
  editId?: number | null;
};
import {
  useState,
  useContext,
  useRef,
  useEffect,
  type CSSProperties,
} from 'react';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';

import TextareaAutosize from 'react-textarea-autosize';
import FormMessage from '@/components/common/FormMessage';
import { AuthContext } from '../../layout/AuthWrapper';
import Image from 'next/image';

import EmojiPicker, { EmojiClickData, Theme } from 'emoji-picker-react';
import { faFaceSmileBeam } from '@fortawesome/free-regular-svg-icons';
import useClickOutside from '@/lib/hooks/useClickOutside';
import { ThemeContext } from '@/components/layout/ThemeWrapper';
import { CommentContext } from './CommentProvider';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { cn } from '@/lib/utils/cn';
import { usePictureCache } from '../picture/usePictureCache';

type CommentFormInputs = {
  comment: string;
};

const CommentForm = ({ pictureId }: { pictureId: number }) => {
  const { user } = useContext(AuthContext);
  const commentFormContext = useContext(CommentContext);
  const { themeState } = useContext(ThemeContext);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<CommentFormInputs>();
  const { addComment } = usePictureCache();

  const onSubmit = async (data: CommentFormInputs) => {
    try {
      const payload: CommentPayload = {
        comment: data.comment,
        pictureId,
        editId: commentFormContext.editId
          ? Number(commentFormContext.editId)
          : undefined,
        replyId: commentFormContext.replyTo?.id
          ? Number(commentFormContext.replyTo?.id)
          : undefined,
      };

      const res = await fetch('/api/v1/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const response = await res.json();

      if (!res.ok) {
        setError('root', { type: 'server', message: response.message });
        return;
      }

      const createdComment = response.data;
      if (!payload.editId) addComment(pictureId);

      // If it's a reply, set it in context so ListReplies can handle it
      if (createdComment?.replyTo) {
        commentFormContext.setAddedReply(createdComment);
      } else {
        // For top-level comments (new or edited), invalidate the comments query
        queryClient.invalidateQueries({
          queryKey: ['comments', pictureId],
        });
      }

      reset();
      commentFormContext.setEditText('');
      commentFormContext.setEditId(null);
      commentFormContext.setReplyTo(null);
    } catch (err) {
      setError('root', { type: 'server', message: 'Failed to submit' });
      console.log(err);
    }
  };

  const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleEmojiClick = (emojiObject: EmojiClickData) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { selectionStart, selectionEnd } = textarea;
    const comment = getValues('comment') || '';
    const newText =
      comment.slice(0, selectionStart) +
      emojiObject.emoji +
      comment.slice(selectionEnd);

    setValue('comment', newText, { shouldValidate: true, shouldDirty: true });

    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd =
        selectionStart + emojiObject.emoji.length;
      textarea.focus();
    }, 0);
  };

  const emojiButtonRef = useRef(null);
  const emojiMenuRef = useRef(null);
  useClickOutside(
    () => setEmojiPickerVisible(false),
    [emojiButtonRef, emojiMenuRef],
  );

  useEffect(() => {
    reset({
      comment: commentFormContext.editId ? commentFormContext.editText : '',
    });
  }, [commentFormContext.editId, commentFormContext.editText, reset]);

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="mt-2">
        <div className="flex flex-col sm:flex-row gap-1 md:gap-4">
          {user && (
            <div>
              Comment as&nbsp;&nbsp;
              <div className="relative w-5 h-5 rounded-full inline-block align-middle">
                <Image
                  {...generatePfpWithPreview(
                    user.pfp,
                    user.pfpPreviewHash,
                    user.pfpStorageVersion,
                    'small',
                  )}
                  fill
                  alt={`${user?.username}'s profile picture`}
                  quality={20}
                  className="rounded-full"
                />
              </div>
              &nbsp;&nbsp;
              <span>{user?.username}</span>
            </div>
          )}
          {commentFormContext.replyTo && (
            <div>
              <button
                type="button"
                onClick={() => commentFormContext.setReplyTo(null)}
                className="text-sp-blue-400 font-bold"
              >
                Replying to {commentFormContext.replyTo.userUsername}{' '}
                <FontAwesomeIcon aria-hidden="true" icon={faXmark} />
              </button>
            </div>
          )}
          {commentFormContext.editId && (
            <div>
              <button
                type="button"
                onClick={() => {
                  commentFormContext.setEditId(null);
                  commentFormContext.setEditText('');
                }}
                className="text-sp-gray-500 dark:text-sp-gray-400"
              >
                Editing a comment{' '}
                <FontAwesomeIcon aria-hidden="true" icon={faXmark} />
              </button>
            </div>
          )}
        </div>
        <div
          className={cn(
            'relative flex flex-row items-start mt-3 rounded-xl outline-hidden border',
            'bg-sp-gray-100 dark:bg-sp-gray-800',
            'border-sp-gray-200 dark:border-sp-gray-600',
            'focus-within:border-sp-gray-300 dark:focus-within:border-sp-gray-400',
            (errors.comment || errors.root) &&
              'border-sp-red-600! focus-within:border-sp-red-400!',
          )}
        >
          <TextareaAutosize
            {...register('comment', { required: 'Comment cannot be empty' })}
            id="comment"
            name="comment"
            ref={(el) => {
              register('comment').ref(el);
              textareaRef.current = el;
            }}
            className="bg-transparent grow min-w-0 pl-4 pr-8 py-3.5 rounded-xl resize-none outline-hidden min-h-14"
            placeholder="Leave a comment..."
            aria-invalid={!!errors.comment || !!errors.root}
            aria-describedby={
              errors.comment
                ? 'comment-error'
                : errors.root
                  ? 'comment-root-error'
                  : undefined
            }
          />
          <button
            type="button"
            className="p-4 text-sp-gray-500 dark:text-sp-gray-400"
            aria-label="Insert emoji"
            onClick={() => setEmojiPickerVisible((prev) => !prev)}
            ref={emojiButtonRef}
          >
            <FontAwesomeIcon aria-hidden="true" icon={faFaceSmileBeam} />
          </button>
          {emojiPickerVisible && (
            <div className="absolute bottom-12 right-0 z-10" ref={emojiMenuRef}>
              <EmojiPicker
                onEmojiClick={handleEmojiClick}
                theme={themeState == 'dark' ? Theme.DARK : Theme.LIGHT}
                width={300}
                style={
                  {
                    '--epr-picker-border-radius': 'var(--radius-xl)',
                    '--epr-search-input-border-radius': 'var(--radius-xl)',
                  } as CSSProperties
                }
              />
            </div>
          )}
          <button
            className="text-sp-blue-400 disabled:text-sp-gray-400 p-4"
            disabled={isSubmitting}
            type="submit"
            aria-label="Submit comment"
          >
            <FontAwesomeIcon aria-hidden="true" icon={faPaperPlane} />
          </button>
        </div>
        {errors.comment && (
          <FormMessage id="comment-error" type="error" className="mt-2">
            {errors.comment.message}
          </FormMessage>
        )}
        {errors.root && (
          <FormMessage id="comment-root-error" type="error" className="mt-2">
            {errors.root.message}
          </FormMessage>
        )}
      </div>
    </form>
  );
};

export default CommentForm;
