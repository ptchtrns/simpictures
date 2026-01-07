"use client";
import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import CommentForm from "./CommentForm";
import {
  createContext,
  useContext,
  Dispatch,
  SetStateAction,
  useState,
} from "react";
import { Button } from "@/components/common/Button";
import CommentSkeleton from "./CommentSkeleton";
import ListReplies from "./ListReplies";
import CommentDisplay from "./Comment";
import { pgComment } from "@/app/types/data/pgComment";
import axios from "axios";
import { AuthContext } from "../auth/AuthWrapper";
import { useInfiniteQuery } from "@tanstack/react-query";

export const CommentFormContext = createContext<{
  addedReply: pgComment | null;
  setAddedReply: Dispatch<SetStateAction<pgComment | null>>;
  replyTo: pgComment | null;
  setReplyTo: Dispatch<SetStateAction<pgComment | null>>;
  editId: number | null;
  setEditId: Dispatch<SetStateAction<number | null>>;
  editText: string;
  setEditText: Dispatch<SetStateAction<string>>;
}>({
  addedReply: null,
  setAddedReply: () => {},
  replyTo: null,
  setReplyTo: () => {},
  editId: null,
  setEditId: () => {},
  editText: "",
  setEditText: () => {},
});

const STEP = 2;

const fetchComments = async ({ pageParam, pictureId }: { pageParam?: number; pictureId: number }) => {
  const result = await axios.get("/api/v1/comment", {
    params: {
      picture_id: pictureId,
      cursor: pageParam,
    },
  });
  return result.data;
};

export default function Comments({
  pictureId,
  commentsNumber,
  isVisible,
}: {
  pictureId: number;
  commentsNumber: number;
  isVisible: boolean;
}) {
  const { user } = useContext(AuthContext);
  const [replyTo, setReplyTo] = useState<pgComment | null>(null);
  const [addedReply, setAddedReply] = useState<pgComment | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['comments', pictureId],
    queryFn: ({ pageParam }) => fetchComments({ pageParam, pictureId }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.more) {
        return allPages.length * STEP;
      }
      return undefined;
    },
    initialPageParam: 0,
    enabled: isVisible,
  });

  const allComments = data?.pages.flatMap(page => page.data) || [];

  return (
    <div className={`${user ? "mt-2 mb-4" : "mb-3"} mx-6`}>
      <CommentFormContext.Provider
        value={{
          addedReply: addedReply,
          setAddedReply: setAddedReply,
          replyTo: replyTo,
          setReplyTo: setReplyTo,
          editId: editId,
          setEditId: setEditId,
          editText: editText,
          setEditText: setEditText,
        }}
      >
        <div className="">
          <div className="">
            {commentsNumber === 0 && (
              <p className="text-sp-gray-500 dark:text-sp-gray-400 ml-4 mb-10 mt-6">
                No comments yet!
              </p>
            )}
            
            {allComments.map(
              (dataPiece: pgComment, index) => (
                  <div key={dataPiece.id + "-" + index}>
                    <CommentDisplay comment={dataPiece} />
                    <ListReplies
                      commentId={dataPiece.id}
                      commentDeleted={dataPiece.is_deleted}
                      repliesNumber={dataPiece.reply_count}
                    />
                  </div>
                ),
            )}
            
            {isLoading && commentsNumber !== 0 && (
              <>
                <CommentSkeleton />
                {commentsNumber !== 1 && <CommentSkeleton />}
              </>
            )}
            
            {hasNextPage && (
              <Button
                icon={faAngleDown}
                text={isFetchingNextPage ? "Loading..." : "More"}
                className="ml-1 mx-auto my-2"
                variant="blue"
                size="small"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              />
            )}
          </div>
          
          {user && <CommentForm pictureId={pictureId} />}
        </div>
      </CommentFormContext.Provider>
    </div>
  );
}