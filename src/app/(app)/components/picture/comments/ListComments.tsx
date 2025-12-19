"use client";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import CommentForm from "./CommentForm";
import {
  useEffect,
  useState,
  createContext,
  useContext,
  Dispatch,
  SetStateAction,
} from "react";
import { Button } from "@/app/components/Button";
import CommentSkeleton from "./CommentSkeleton";
import ListReplies from "./ListReplies";
import CommentDisplay from "./Comment";
import { pgComment } from "@/app/types/data/pgComment";
import axios from "axios";
import { AuthContext } from "../../AuthWrapper";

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

export default function ListComments({
  pictureId,
  commentsNumber,
}: {
  pictureId: number;
  commentsNumber: number;
}) {
  const { user } = useContext(AuthContext);

  const step = 2;
  const [data, setData] = useState<pgComment[]>([]); // new data is set here
  const [replyTo, setReplyTo] = useState<pgComment | null>(null);
  const [skip, setSkip] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMore, setIsMore] = useState<boolean>(false);
  const [addedReply, setAddedReply] = useState<pgComment | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    async function fetchComments() {
      setLoading(true);
      if (commentsNumber != 0) {
        const result = (
          await axios.get("/api/v1/comment", {
            params: {
              picture_id: pictureId,
              skip: skip,
              limit: step,
            },
          })
        ).data;
        setData((data) => [...data, ...result.comments]);
        setIsMore(result.more);
      }
      setLoading(false);
    }
    fetchComments();
  }, [pictureId, skip, commentsNumber, step]);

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
              <>
                <p className="text-sp-gray-500 dark:text-sp-gray-400 ml-4 mb-10 mt-6">
                  No comments yet!
                </p>
              </>
            )}
            {data.map(
              (dataPiece: pgComment, index) =>
                !dataPiece.reply_to && (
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
            {loading && commentsNumber != 0 && (
              <>
                <CommentSkeleton />
                {commentsNumber != 1 && <CommentSkeleton />}
              </>
            )}
            {isMore && (
              <Button
                icon={faAngleDown}
                text="More"
                className="ml-1 mx-auto my-2"
                variant="blue"
                size="small"
                onClick={() => {
                  setSkip(skip + step);
                }}
              />
            )}
          </div>
          {user && (
            <CommentForm pictureId={pictureId} editId={editId} setData={setData} />
          )}
        </div>
      </CommentFormContext.Provider>
    </div>
  );
}
