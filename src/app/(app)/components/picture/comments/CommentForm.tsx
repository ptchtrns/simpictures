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
} from "react";

import TextareaAutosize from "react-textarea-autosize";
import { CommentFormContext } from "./ListComments";
import { pgComment } from "@/app/types/data/pgComment";
import FormMessage from "@/app/components/FormMessage";
import handleSubmit from "@/lib/submitWrapper";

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
  const initialState: CommentFormStateType = useMemo(() => {
    return {
      // initial messages state
      comment: null,
      result: "", // success means that comment has been successfully added
    };
  }, []);

  const commentFormContext = useContext(CommentFormContext);

  const [state, formAction] = useActionState(createEditComment, initialState);
  const [commentValue, setCommentValue] = useState("");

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
      <div className="mx-3">
        <span className="">
          {commentFormContext.replyTo && (
            <button
              onClick={() => commentFormContext.setReplyTo(null)}
              className="text-color-secondary"
            >
              Replying to {commentFormContext.replyTo.user_username}{" "}
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </span>
        <span className="">
          {commentFormContext.editId && (
            <button
              onClick={() => {
                commentFormContext.setEditId("");
                commentFormContext.setEditText("");
              }}
              className="text-color-secondary"
            >
              Editing a comment <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </span>
        <div className="flex flex-row items-start mt-4 with-rounded with-border with-background w-3/4">
          <TextareaAutosize
            className="bg-transparent grow pl-4 pr-8 py-2 rounded-2xl resize-none outline-none min-h-14"
            placeholder="Write a comment"
            name="comment"
            id="comment"
            value={commentValue}
            onChange={(e) => {
              setCommentValue(e.target.value);
              if (commentFormContext.editId) {
                commentFormContext.setEditText(e.target.value);
              }
            }}
          />
          <button className="bg-bmain border-2 border-bd1 rounded-xl text-sm text-white py-2 px-3 m-1">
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
