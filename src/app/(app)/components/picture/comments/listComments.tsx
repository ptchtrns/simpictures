"use client"

import {
  faHeart,
  faEllipsis,
  faComments,
  faReply,
  faPaperPlane,
  faAngleDown,
  faComment
} from "@fortawesome/free-solid-svg-icons";
import { faHeart as regularFaHeart } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import CommentForm from "./commentForm";
import { useEffect, useState, createContext, useContext } from 'react'
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import CommentSkeleton from "./commentSkeleton";
import ListReplies from "./listReplies";
import CommentDisplay from "./comment";
import { UserContext } from "../../../UserProvider";
import { pgComment } from "@/app/types/data/pgComment";
import axios from "axios";

export const CommentFormContext = createContext<{
  addedReply: pgComment | null,
  setAddedReply: any,
  replyTo: any,
  setReplyTo: any,
  editId: string,
  setEditId: any,
  editText: string,
  setEditText: any
} >({
  addedReply: null,
  setAddedReply: () => {},
  replyTo: {},
  setReplyTo: () => {},
  editId: "",
  setEditId: () => {},
  editText: "",
  setEditText: () => {}
})

export default function ListComments ({pictureId, commentsNumber}: {pictureId: number, commentsNumber: number}) {
  const user = useContext(UserContext)

  const [step, setStep] = useState<number>(2) // show this amount of replies at each request
  const [data, setData] = useState<pgComment[]>([]) // new data is set here
  const [replyTo, setReplyTo] = useState("")
  const [originalReplyTo, setOriginalReplyTo] = useState("")
  const [skip, setSkip] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [isMore, setIsMore] = useState<boolean>(false)
  const [addedReply, setAddedReply] = useState<pgComment | null>(null)
  const [commentsNumberState, setCommentsNumberState] = useState<number>(commentsNumber)
  const [editId, setEditId] = useState("")
  const [editText, setEditText] = useState("")

  useEffect(() => {
    async function fetchComments(){
      setLoading(true)
      if(commentsNumber != 0){
        const result = (await axios.get('/api/v1/getFullCommentData', {
            params: {
              picture_id: pictureId,
              skip: skip,
              limit: step,
            }
          })).data
        setData(data => [...data, ...result.comments])
        setIsMore(result.more)
      }
      setLoading(false)
    }
    fetchComments()
  }, [pictureId, skip, commentsNumber, step])

  return(
    <div className="mt-1">
      <div className="flex flex-row py-1 px-6">
        <div className="flex flex-col w-4 mr-4 items-center">
          <FontAwesomeIcon icon={faComment} className="text-bw2 mt-1 text-color-secondary" />
        </div>
        <div className="flex flex-col grow">
          <span>Comments - {commentsNumber}</span>
        </div>
      </div>
      <CommentFormContext.Provider value={{addedReply: addedReply, setAddedReply: setAddedReply, replyTo: replyTo, setReplyTo: setReplyTo, editId: editId, setEditId: setEditId, editText: editText, setEditText: setEditText}}>
        <div className="mt-1">
          <div className="mx-4">
            {commentsNumber === 0 && (
              <>
              <p className="text-color-secondary ml-4 mb-10 mt-6">No comments yet!</p>
              </>
            )}
            {data.map((dataPiece: any) =>
              !(dataPiece.reply_to) && (
                <div key={dataPiece.id}>
                  <CommentDisplay comment={JSON.stringify(dataPiece)} />
                  <ListReplies commentId={dataPiece.id} commentDeleted={dataPiece.is_deleted} repliesNumber={dataPiece.reply_count} />
                </div>
              )
            )}
            { loading && commentsNumber != 0 && (
              <>
                <CommentSkeleton />
                { commentsNumber != 1 && <CommentSkeleton /> }
              </>
            )}
            {isMore && (
              <StyledButton icon={faAngleDown} text="More" className="ml-1 inline-block mx-auto my-2 text-white" buttonClassName="btn-min btn-blue" onClick={() => {
                setSkip(skip+step)
              }} />
            )}
          </div>
          { user && <CommentForm pictureId={pictureId} data={data} setData={setData} /> }
        </div>
      </CommentFormContext.Provider>
    </div>
  )
}