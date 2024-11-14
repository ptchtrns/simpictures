"use client";

import { faAngleDown, faComment } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import CommentForm from "./CommentForm";
import {
  useEffect,
  useState,
  createContext,
  useContext,
  Dispatch,
  SetStateAction,
} from "react";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import CommentSkeleton from "./CommentSkeleton";
import ListReplies from "./ListReplies";
import CommentDisplay from "./Comment";
import { UserContext } from "../../../UserProvider";
import { pgComment } from "@/app/types/data/pgComment";
import axios from "axios";

export const CommentFormContext = createContext<{
  addedReply: pgComment | null;
  setAddedReply: Dispatch<SetStateAction<pgComment | null>>;
  replyTo: pgComment | null;
  setReplyTo: Dispatch<SetStateAction<pgComment | null>>;
  editId: string;
  setEditId: Dispatch<SetStateAction<string>>;
  editText: string;
  setEditText: Dispatch<SetStateAction<string>>;
}>({
  addedReply: null,
  setAddedReply: () => {},
  replyTo: null,
  setReplyTo: () => {},
  editId: "",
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
  const user = useContext(UserContext);

  const step = 2;
  const [data, setData] = useState<pgComment[]>([]); // new data is set here
  const [replyTo, setReplyTo] = useState<pgComment | null>(null);
  const [skip, setSkip] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [isMore, setIsMore] = useState<boolean>(false);
  const [addedReply, setAddedReply] = useState<pgComment | null>(null);
  const [editId, setEditId] = useState("");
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
    <div className="mt-1">
      <div className="flex flex-row py-1 px-6">
        <div className="flex flex-col w-4 mr-4 items-center">
          <FontAwesomeIcon
            icon={faComment}
            className="text-bw2 mt-1 text-color-secondary"
          />
        </div>
        <div className="flex flex-col grow">
          <span>Comments - {commentsNumber}</span>
        </div>
      </div>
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
        <div className="mt-1">
          <div className="mx-4">
            {commentsNumber === 0 && (
              <>
                <p className="text-color-secondary ml-4 mb-10 mt-6">
                  No comments yet!
                </p>
              </>
            )}
            {data.map(
              (dataPiece: pgComment, index) =>
                !dataPiece.reply_to && (
                  <div key={dataPiece.id + "-" + index}>
                    <CommentDisplay comment={JSON.stringify(dataPiece)} />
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
              <StyledButton
                icon={faAngleDown}
                text="More"
                className="ml-1 inline-block mx-auto my-2 text-white"
                buttonClassName="btn-min btn-blue"
                onClick={() => {
                  setSkip(skip + step);
                }}
              />
            )}
          </div>
          {user && (
            <CommentForm pictureId={pictureId} data={data} setData={setData} />
          )}
        </div>
      </CommentFormContext.Provider>
    </div>
  );
}
