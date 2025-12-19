"use client";

import { faPaperPlane, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import createEditComment from "@/app/actions/picture/comments/createEditComment";
import {
  useState,
  useContext,
  Dispatch,
  SetStateAction,
  useRef,
} from "react";
import { useForm } from "react-hook-form";

import TextareaAutosize from "react-textarea-autosize";
import { CommentFormContext } from "./ListComments";
import { pgComment } from "@/app/types/data/pgComment";
import FormMessage from "@/app/components/FormMessage";
import { AuthContext } from "../../AuthWrapper";
import Image from "next/image";
import { pfpWithPreview } from "@/lib/profileImages";

import EmojiPicker, { EmojiClickData, Theme } from "emoji-picker-react";
import { faFaceSmileBeam } from "@fortawesome/free-regular-svg-icons";
import useClickOutside from "@/lib/useClickOutside";
import { ThemeContext } from "@/app/components/ThemeWrapper";
import { motion } from "framer-motion";

export default function CommentForm({
  pictureId,
  setData,
  editId,
}: {
  pictureId: number;
  setData: Dispatch<SetStateAction<pgComment[]>>;
  editId: number | null;
}) {
  const { user } = useContext(AuthContext);

  const commentFormContext = useContext(CommentFormContext);

  const { themeState } = useContext(ThemeContext);

  const { register, handleSubmit, reset, setValue, getValues, setError, formState: { isSubmitting, errors } } = useForm<{ comment: string }>({
    defaultValues: { comment: editId ? commentFormContext.editText : "" },
  });

  const onSubmit = async (data: { comment: string }) => {
    try {
      const formData = new FormData();
      formData.append("comment", data.comment);
      formData.append("picture_id", pictureId.toString());
      if (editId) formData.append("edit_id", editId.toString());
      if (commentFormContext.replyTo?.id) {
        formData.append("reply_to_id", commentFormContext.replyTo.id.toString());
      }

      const response = await createEditComment(formData);

      // Handle server errors via RHF setError
      if (response.error) {
        setError("root", { type: "server", message: response.error });
        return;
      }

      // Update state with new/edited comment
      if (response.comment?.reply_to) {
        commentFormContext.setAddedReply(response.comment);
      } else if (response.comment) {
        setData(prev => {
          const updated = [...prev];
          const index = updated.findIndex(c => c.id === response.comment!.id);
          if (index !== -1) updated[index] = response.comment!;
          else updated.push(response.comment!);
          return updated;
        });
      }

      // Reset form
      reset();
      commentFormContext.setEditText("");
      commentFormContext.setEditId(null);
      commentFormContext.setReplyTo(null);

    } catch (err: unknown) {
      // Network or unexpected errors
      let message = "Failed to submit";
      if (err instanceof Error) message = err.message;
      else if (typeof err === "string") message = err;

      setError("root", { type: "server", message });
    }
  };
  const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleEmojiClick = (emojiObject: EmojiClickData) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const { selectionStart, selectionEnd } = textarea;
    const comment = getValues("comment") || "";
    const newText =
      comment.slice(0, selectionStart) +
      emojiObject.emoji +
      comment.slice(selectionEnd);

    setValue("comment", newText, { shouldValidate: true, shouldDirty: true });

    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = selectionStart + emojiObject.emoji.length;
      textarea.focus();
    }, 0);
  };

  const emojiButtonRef = useRef(null);
  const emojiMenuRef = useRef(null);
  useClickOutside(
    () => setEmojiPickerVisible(false),
    [emojiButtonRef, emojiMenuRef],
  );

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="mt-2">
        <div className="flex flex-col sm:flex-row gap-1 md:gap-4">
          <div>
            Comment as&nbsp;&nbsp;
            <div className="relative w-5 h-5 rounded-full inline-block align-middle">
              <Image
                {...pfpWithPreview(
                  user?.pfp || "",
                  user?.pfp_preview_hash || "",
                )}
                fill
                alt="profile picture"
                quality={20}
                className="rounded-full"
              />
            </div>
            &nbsp;&nbsp;
            <span>{user?.username}</span>
          </div>
          {commentFormContext.replyTo && (
            <div>
              <button
                onClick={() => commentFormContext.setReplyTo(null)}
                className="text-sp-blue-400 font-bold"
              >
                Replying to {commentFormContext.replyTo.user_username}{" "}
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
          )}
          {commentFormContext.editId && (
            <div>
              <button
                onClick={() => {
                  commentFormContext.setEditId(null);
                  commentFormContext.setEditText("");
                }}
                className="text-sp-gray-500 dark:text-sp-gray-400"
              >
                Editing a comment <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
          )}
        </div>
        <div className="relative bg-sp-gray-100 dark:bg-sp-gray-800 flex flex-row items-start mt-3 rounded-xl outline-hidden border border-sp-gray-200 dark:border-sp-gray-600">
          <TextareaAutosize
            {...register("comment", { required: "Comment cannot be empty" })}
            name="comment"
            ref={textareaRef}
            value={getValues("comment") || ""} // controlled
            onChange={(e) => setValue("comment", e.target.value, { shouldValidate: true, shouldDirty: true })}
            className="bg-transparent grow min-w-0 pl-4 pr-8 py-3.5 rounded-xl resize-none outline-hidden min-h-14"
            placeholder="Leave a comment..."
          />
          <button
            type="button"
            className="p-4 text-sp-gray-500 dark:text-sp-gray-400"
            onClick={() => setEmojiPickerVisible((prev) => !prev)}
            ref={emojiButtonRef}
          >
            <FontAwesomeIcon icon={faFaceSmileBeam} />
          </button>
          {emojiPickerVisible && (
            <motion.div
              className="absolute bottom-12 right-0 z-10"
              ref={emojiMenuRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
            >
              <EmojiPicker
                onEmojiClick={handleEmojiClick}
                theme={themeState == "dark" ? Theme.DARK : Theme.LIGHT}
                width={300}
              />
            </motion.div>
          )}
          <button
            className="text-sp-blue-400 disabled:text-sp-gray-400 p-4"
            disabled={isSubmitting}
            type="submit"
          >
            <FontAwesomeIcon icon={faPaperPlane} />
          </button>
        </div>
        {/* Client-side validation error */}
        {errors.comment && (
          <FormMessage type="error" className="mt-2">
            {errors.comment.message}
          </FormMessage>
        )}
        {errors.root && (
          <FormMessage type="error" className="mt-2">
            {errors.root.message}
          </FormMessage>
        )}
      </div>
    </form>
  );
}
