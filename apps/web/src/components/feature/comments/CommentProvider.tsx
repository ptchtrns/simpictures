import { pgComment } from "@/app/types/data/pgComment";
import { createContext, Dispatch, ReactNode, SetStateAction, useState } from "react";

export const CommentContext = createContext<{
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

const CommentsProvider = ({ children }: { children: ReactNode }) => {
    const [replyTo, setReplyTo] = useState<pgComment | null>(null);
    const [addedReply, setAddedReply] = useState<pgComment | null>(null);
    const [editId, setEditId] = useState<number | null>(null);
    const [editText, setEditText] = useState("");

    return (
        <CommentContext.Provider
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
            {children}
        </CommentContext.Provider>
    );
}

export default CommentsProvider;