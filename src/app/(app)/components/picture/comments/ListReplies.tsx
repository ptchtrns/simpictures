"use client";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import { useContext, useEffect, useState } from "react";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { CommentFormContext } from "./ListComments";
import CommentDisplay from "./Comment";
import { pgComment } from "@/app/types/data/pgComment";
import CommentSkeleton from "./CommentSkeleton";
import axios from "axios";

export default function ListReplies({
  commentId,
  commentDeleted, // eslint-disable-line @typescript-eslint/no-unused-vars
  repliesNumber,
}: {
  commentId: number;
  commentDeleted: boolean;
  repliesNumber: number;
}) {
  const [step, setStep] = useState(1); // show this amount of replies at each request
  const [replies, setReplies] = useState<pgComment[]>([]);
  const [skip, setSkip] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMore, setIsMore] = useState<boolean>(false);

  const commentFormContext = useContext(CommentFormContext);

  /*   useEffect(() => {
    if(commentDeleted){
      setReplies(replies => replies.map(reply => { return { ...reply, is_deleted: true } }))
    }
  }, [commentDeleted]) */

  useEffect(() => {
    async function fetchReplies() {
      setLoading(true);
      const result = (
        await axios.get("/api/v1/replies", {
          params: {
            comment_id: commentId,
            skip: skip,
            limit: step,
          },
        })
      ).data;
      setReplies((replies) => [...replies, ...result.replies]);
      setIsMore(result.more);
      setLoading(false);
    }

    fetchReplies();
  }, [commentId, skip, step, repliesNumber]);

  useEffect(() => {
    // useEffect on new reply added by through the comment form
    if (!commentFormContext.addedReply) {
      return;
    }

    // Check if the new reply's reply_to matches any existing reply's _id
    const newReply = commentFormContext.addedReply; // new reply variable

    const oldReplies = [...replies];
    const index = oldReplies.findIndex(
      (comment: pgComment) => comment.id === newReply.id,
    ); // index of a comment with same _id

    if (index !== -1) {
      // if a reply with same _id already exists, edit the existing comment
      oldReplies[index] = newReply;
      setReplies(oldReplies);
      return;
    }

    const isAddedReplyToExistingReply = replies.some((reply) => {
      return reply && reply.id === newReply.reply_to;
    });
    if (isAddedReplyToExistingReply || newReply.reply_to === commentId) {
      // if replied to an existing reply, or to a non-reply comment
      // Add the new reply to the replies state
      setReplies((replies) => [...replies, newReply]);
    }

    // Reset addedRepliesContext.addedReplies
    commentFormContext.setAddedReply(null);
  }, [commentFormContext, commentId, replies]);

  return (
    <div className="relative">
      <div className="absolute left-1 top-2.5 bottom-2.5 w-0.5 bg-sp-gray-200 dark:bg-sp-gray-500 rounded-full"></div>
      <div className="ml-4">
        {replies.map((reply: pgComment, index) => (
          <CommentDisplay
            comment={JSON.stringify(reply)}
            key={reply.id + "-" + index}
          />
        ))}
        {loading && repliesNumber != 0 && (
          <>
            <CommentSkeleton />
            {repliesNumber != 1 && replies.length !== 0 && <CommentSkeleton />}
            {repliesNumber != 1 && replies.length !== 0 && <CommentSkeleton />}
          </>
        )}
        {isMore && (
          <StyledButton
            icon={faAngleDown}
            text="More"
            className="inline-block mx-auto text-white my-2"
            buttonClassName="btn-min btn-blue"
            onClick={() => {
              setSkip(skip + step);
              if (step === 1) setStep(3); // set step to three after the initial loading
            }}
          />
        )}
      </div>
    </div>
  );
}
