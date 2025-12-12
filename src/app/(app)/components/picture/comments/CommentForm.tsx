"use client";

import { faPaperPlane, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import createEditComment from "@/app/actions/picture/comments/createEditComment";
import {
  useEffect,
  useState,
  useCallback,
  useContext,
  useMemo,
  useActionState,
  Dispatch,
  SetStateAction,
  useRef,
} from "react";

import TextareaAutosize from "react-textarea-autosize";
import { CommentFormContext } from "./ListComments";
import { pgComment } from "@/app/types/data/pgComment";
import FormMessage from "@/app/components/FormMessage";
import handleSubmit from "@/lib/submitWrapper";
import { AuthContext } from "../../AuthWrapper";
import Image from "next/image";
import { pfpWithPreview } from "@/lib/profileImages";

import EmojiPicker, { EmojiClickData, Theme } from "emoji-picker-react";
import { faFaceSmileBeam } from "@fortawesome/free-regular-svg-icons";
import useClickOutside from "@/lib/useClickOutside";
import { ThemeContext } from "@/app/components/ThemeWrapper";
import { motion } from "framer-motion";

type CommentFormStateType = {
  comment: pgComment | null;
  result: "success" | "";
};

/**
 * data and setData - for new comments
 * @returns
 */

export default function CommentForm({
  pictureId,
  data, // eslint-disable-line @typescript-eslint/no-unused-vars
  setData,
}: {
  pictureId: number;
  data: pgComment[];
  setData: Dispatch<SetStateAction<pgComment[]>>;
}) {
  const { user } = useContext(AuthContext);
  const initialState: CommentFormStateType = useMemo(() => {
    return {
      // initial messages state
      comment: null,
      result: "", // success means that comment has been successfully added
    };
  }, []);

  const commentFormContext = useContext(CommentFormContext);

  const { themeState } = useContext(ThemeContext);

  const [state, formAction, isPending] = useActionState(
    createEditComment,
    initialState,
  );
  const [commentValue, setCommentValue] = useState("");
  const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleEmojiClick = (emojiObject: EmojiClickData) => {
    if (textareaRef.current) {
      const { selectionStart, selectionEnd } = textareaRef.current;
      const newText =
        commentValue.slice(0, selectionStart) +
        emojiObject.emoji +
        commentValue.slice(selectionEnd);
      setCommentValue(newText);

      // Update the cursor position
      setTimeout(() => {
        textareaRef.current!.selectionStart =
          textareaRef.current!.selectionEnd =
            selectionStart + emojiObject.emoji.length;
      }, 0);
    }
  };

  const emojiButtonRef = useRef(null);
  const emojiMenuRef = useRef(null);
  useClickOutside(
    () => setEmojiPickerVisible(false),
    [emojiButtonRef, emojiMenuRef],
  );

  const updateComments = useCallback(
    (newComment: pgComment) => {
      setData((prevComments: pgComment[]) => {
        const updatedComments = [...prevComments];
        const index = updatedComments.findIndex(
          (comment: pgComment) => comment.id === newComment.id,
        ); // index of a comment with same id

        if (index !== -1) {
          // if comment with same id already exists
          updatedComments[index] = newComment;
          return updatedComments; // return array of comments with an updated comment
        }

        return [...updatedComments, newComment]; // else, just add a new comment
      });
    },
    [setData],
  );

  const updateReplies = useCallback(
    (newComment: pgComment) => {
      // replies are updated inside the replies component instead
      commentFormContext.setAddedReply(newComment);
    },
    [commentFormContext],
  );

  useEffect(() => {
    // when form state changes
    if (state.result !== "success" || !state.comment) {
      return;
    }

    if (state.comment.reply_to) {
      updateReplies(state.comment);
    } else {
      updateComments(state.comment);
    }

    setCommentValue("");

    commentFormContext.setEditText("");
    commentFormContext.setEditId("");

    commentFormContext.setReplyTo(null);

    state.result = "";
    state.comment = null;
  }, [state, updateComments, updateReplies, commentFormContext]);

  useEffect(() => {
    // when editId state is edited
    if (commentFormContext.editId) {
      setCommentValue(commentFormContext.editText);
    } else {
      setCommentValue("");
    }
  }, [commentFormContext.editId, commentFormContext.editText]);

  return (
    <form
      onSubmit={(e) => {
        handleSubmit(e, formAction);
      }}
    >
      <input
        type="hidden"
        name="picture_id"
        id="picture_id"
        value={pictureId}
      />
      <input
        type="hidden"
        name="edit_id"
        id="edit_id"
        value={commentFormContext.editId}
      />
      <input
        type="hidden"
        name="reply_to_id"
        id="reply_to_id"
        value={commentFormContext.replyTo ? commentFormContext.replyTo.id : ""}
      />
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
                  commentFormContext.setEditId("");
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
            className="bg-transparent grow min-w-0 pl-4 pr-8 py-3.5 rounded-xl resize-none outline-hidden min-h-14"
            placeholder="Leave a comment..."
            name="comment"
            id="comment"
            value={commentValue}
            onChange={(e) => {
              setCommentValue(e.target.value);
              if (commentFormContext.editId) {
                commentFormContext.setEditText(e.target.value);
              }
            }}
            ref={textareaRef}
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
            disabled={isPending}
          >
            <FontAwesomeIcon icon={faPaperPlane} />
          </button>
        </div>
        <div className="mt-2">
          <FormMessage>
            {state.result !== "success" && state.result}
          </FormMessage>
        </div>
      </div>
    </form>
  );
}
