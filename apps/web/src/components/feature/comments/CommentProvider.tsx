import type { CommentRow, InsertedComment } from '@/db/queries/comments';
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useState,
} from 'react';

export const CommentContext = createContext<{
  addedReply: InsertedComment | null;
  setAddedReply: Dispatch<SetStateAction<InsertedComment | null>>;
  replyTo: CommentRow | null;
  setReplyTo: Dispatch<SetStateAction<CommentRow | null>>;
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
  editText: '',
  setEditText: () => {},
});

const CommentsProvider = ({ children }: { children: ReactNode }) => {
  const [replyTo, setReplyTo] = useState<CommentRow | null>(null);
  const [addedReply, setAddedReply] = useState<InsertedComment | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');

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
};

export default CommentsProvider;
