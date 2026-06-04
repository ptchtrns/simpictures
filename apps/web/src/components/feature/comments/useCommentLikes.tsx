import { useMutation } from '@tanstack/react-query';
import { useContext, useState, useRef, useEffect } from 'react';
import { AuthContext } from '../auth/AuthWrapper';
import { pgComment } from '@/app/types/data/pgComment';

// TODO: behaviour seems different from picture likes

// Toggle like function that returns what action was performed
const toggleCommentLike = async (
  commentId: number,
): Promise<'added' | 'removed'> => {
  const result = await fetch(`/api/v1/comments/${commentId}/like`, {
    method: 'POST',
  }).then((r) => r.json() as Promise<{ action: 'removed' | 'added' }>);
  return result.action;
};

export const useCommentLikes = (
  comment: pgComment,
  initialLikeCount: number,
  initialIsLiked: boolean,
) => {
  const { user } = useContext(AuthContext);

  // Local state for optimistic UI
  const [likesNumber, setLikesNumber] = useState<number>(initialLikeCount);
  const [isLiked, setIsLiked] = useState<boolean>(initialIsLiked);
  const isLikedRef = useRef(isLiked);

  useEffect(() => {
    isLikedRef.current = isLiked;
  }, [isLiked]);

  // Mutation for toggling like
  const mutation = useMutation({
    mutationFn: ({ commentId }: { commentId: number }) =>
      toggleCommentLike(commentId),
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
    mutation.mutate({ commentId: comment.id });
  };

  return {
    likesNumber,
    isLiked,
    handleLikeClick,
    isPending: mutation.isPending,
    error: mutation.error,
  };
};
