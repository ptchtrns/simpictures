"use client";
import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import CommentForm from "./CommentForm";
import {
  useContext,
} from "react";
import { Button } from "@/components/common/Button";
import CommentSkeleton from "./CommentSkeleton";
import CommentDisplay from "./Comment";
import { pgComment } from "@/app/types/data/pgComment";
import axios from "axios";
import { AuthContext } from "../auth/AuthWrapper";
import { useInfiniteQuery } from "@tanstack/react-query";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";

const fetchComments = async ({ pageParam, pictureId, commentId }: { pageParam?: number; pictureId?: number; commentId?: number; }) => {
  const result = await axios.get("/api/v1/comments", {
    params: {
      picture_id: pictureId,
      comment_id: commentId,
      cursor: pageParam,
    },
  });
  return result.data;
};

export default function CommentList({
  pictureId,
  commentId,
  commentsNumber,
  isVisible,
  className,
}: {
  pictureId: number;
  commentId?: number;
  commentsNumber: number;
  isVisible: boolean;
  className?: string;
}) {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['comments', pictureId, commentId],
    queryFn: ({ pageParam }) => fetchComments({ pageParam, pictureId, commentId }),
    getNextPageParam: (lastPage) => lastPage.more ? lastPage.cursor : undefined,
    initialPageParam: undefined,
    enabled: isVisible,
  });

  const allComments = data?.pages.flatMap(page => page.data) || [];

  return (
    <div className={twMerge(clsx("flex flex-col gap-4", className))}>
      {commentsNumber === 0 && (
        <p className="text-sp-gray-500 dark:text-sp-gray-400 ml-4 mb-10 mt-6">
          No comments yet!
        </p>
      )}
      
      {allComments.map(
        (dataPiece: pgComment, index) => (
            <div key={dataPiece.id + "-" + index}>
              <CommentDisplay comment={dataPiece} />
              {!dataPiece.is_reply &&
              <div className="flex gap-2">
                <div className="w-0.5 bg-sp-gray-200 dark:bg-sp-gray-500 rounded-full ml-2 shrink-0"></div>
                <CommentList
                  pictureId={pictureId}
                  commentId={dataPiece.id}
                  isVisible={isVisible}
                  commentsNumber={dataPiece.reply_count}
                  className="grow"
                />
              </div>
              }
            </div>
          ),
      )}
      
      {isLoading && commentsNumber != 0 && (
        <>
          <CommentSkeleton />
          {commentsNumber !== 1 && <CommentSkeleton />}
        </>
      )}
      
      {hasNextPage && (
        <Button
          icon={faAngleDown}
          text={isFetchingNextPage ? "Loading..." : "More"}
          variant="blue"
          size="small"
          className="w-fit"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        />
      )}
    </div>
  );
}