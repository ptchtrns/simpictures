"use client";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";

import { Button } from "@/components/common/Button";
import { CommentFormContext } from "./ListComments";
import CommentDisplay from "./Comment";
import CommentSkeleton from "./CommentSkeleton";
import { pgComment } from "@/app/types/data/pgComment";

export default function ListReplies({
  commentId,
  repliesNumber,
}: {
  commentId: number;
  commentDeleted: boolean;
  repliesNumber: number;
}) {
  const [skip, setSkip] = useState(0);
  const [fetchedReplies, setFetchedReplies] = useState<pgComment[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const { addedReply } = useContext(CommentFormContext);

  const limit = skip === 0 ? 1 : 3;

  useEffect(() => {
    let cancelled = false;

    async function fetchReplies() {
      setIsFetching(true);

      const { data } = await axios.get("/api/v1/replies", {
        params: { comment_id: commentId, skip, limit },
      });

      if (!cancelled) {
        setFetchedReplies(prev => [...prev, ...data.replies]);
        setHasMore(data.more);
        setIsFetching(false);
      }
    }

    fetchReplies();
    return () => {
      cancelled = true;
    };
  }, [commentId, skip, limit]);

  const replies = useMemo(() => {
    if (!addedReply) return fetchedReplies;

    const applies =
      addedReply.reply_to === commentId ||
      fetchedReplies.some(r => r.id === addedReply.reply_to);

    if (!applies) return fetchedReplies;

    const index = fetchedReplies.findIndex(r => r.id === addedReply.id);

    if (index !== -1) {
      const copy = [...fetchedReplies];
      copy[index] = addedReply;
      return copy;
    }

    return [...fetchedReplies, addedReply];
  }, [fetchedReplies, addedReply, commentId]);

  return (
    <div className="relative">
      <div className="absolute left-1 top-2.5 bottom-2.5 w-0.5 bg-sp-gray-200 dark:bg-sp-gray-500 rounded-full" />
      <div className="ml-4">
        {replies.map(reply => (
          <CommentDisplay key={reply.id} comment={reply} />
        ))}

        {isFetching && repliesNumber > 0 && (
          <>
            <CommentSkeleton />
            {replies.length > 0 && repliesNumber > 1 && <CommentSkeleton />}
            {replies.length > 0 && repliesNumber > 2 && <CommentSkeleton />}
          </>
        )}

        {hasMore && (
          <Button
            icon={faAngleDown}
            text="More"
            variant="blue"
            size="small"
            onClick={() => setSkip(s => s + limit)}
          />
        )}
      </div>
    </div>
  );
}
