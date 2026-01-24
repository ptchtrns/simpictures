import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useContext, useState, useRef, useEffect } from "react";
import { AuthContext } from "../auth/AuthWrapper";
import { pgComment } from "@/app/types/data/pgComment";

// Toggle like function that returns what action was performed
const toggleCommentLike = async (commentId: number, currentlyLiked: boolean): Promise<"added" | "removed"> => {
  const result = await axios.post<{ action: "removed" | "added" }>(
    `/api/v1/comments/${commentId}/like`,
  );
  return result.data.action;
};

export const useCommentLikes = (
  comment: pgComment,
  initialLikeCount: number,
  initialIsLiked: boolean,
) => {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();

  // Local state for optimistic UI
  const [likesNumber, setLikesNumber] = useState<number>(initialLikeCount);
  const [isLiked, setIsLiked] = useState<boolean>(initialIsLiked);
  const isLikedRef = useRef(isLiked);

  useEffect(() => {
    setLikesNumber(initialLikeCount);
    setIsLiked(initialIsLiked);
    isLikedRef.current = initialIsLiked;
  }, [comment.id, initialLikeCount, initialIsLiked]);

  useEffect(() => {
    isLikedRef.current = isLiked;
  }, [isLiked]);

  // Mutation for toggling like
  const mutation = useMutation({
    mutationFn: ({ commentId, currentlyLiked }: { commentId: number; currentlyLiked: boolean }) =>
      toggleCommentLike(commentId, currentlyLiked),
    onMutate: async () => {
      if (!user) return;
      const previousLikesNumber = likesNumber;
      const previousIsLiked = isLiked;
      setLikesNumber((prev) => (previousIsLiked ? prev - 1 : prev + 1));
      setIsLiked((prev) => !prev);
      return {
        previousLikesNumber,
        previousIsLiked,
      };
    },
    onError: (err, variables, context) => {
      // Rollback to previous state
      if (context) {
        setIsLiked(context.previousIsLiked);
        setLikesNumber(context.previousLikesNumber);
      }
    },
  });

  const handleLikeClick = () => {
    if (!user || mutation.isPending) return;
    mutation.mutate({ commentId: comment.id, currentlyLiked: isLikedRef.current });
  };

  return {
    likesNumber,
    isLiked,
    handleLikeClick,
    isPending: mutation.isPending,
    error: mutation.error,
  };
};
