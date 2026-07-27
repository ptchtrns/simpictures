import {
  useQuery,
  useMutation,
  QueryFunctionContext,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiResponse } from '@/types/response';
import { useContext, useState, useRef, useEffect } from 'react';
import { AuthContext } from '../../layout/AuthWrapper';
import type { CommentRow } from '@/db/queries/comments';

export type LikedUser = {
  id: number;
  username: string;
  pfp: string | null;
  pfpPreviewHash: string | null;
  pfpStorageVersion: 1 | 2;
};

const fetchLikedUsers = async ({
  queryKey,
}: QueryFunctionContext): Promise<LikedUser[]> => {
  const [, commentId] = queryKey as [string, number];
  const res = await fetch(`/api/v1/comments/${commentId}/likes`).then(
    (r) => r.json() as Promise<ApiResponse<LikedUser[]>>,
  );
  return res?.data ?? [];
};

const toggleCommentLike = async (
  commentId: number,
): Promise<'added' | 'removed'> => {
  const result = await fetch(`/api/v1/comments/${commentId}/like`, {
    method: 'POST',
  }).then((r) => r.json() as Promise<{ action: 'removed' | 'added' }>);
  return result.action;
};

export const useCommentLikes = (
  comment: CommentRow,
  initialLikeCount: number,
  initialIsLiked: boolean,
  modalOpened: boolean,
) => {
  const { user } = useContext(AuthContext);

  const queryClient = useQueryClient();

  const {
    data: likedUsers = null,
    isLoading,
    error,
  } = useQuery<LikedUser[]>({
    queryKey: ['commentLikedUsers', comment.id],
    queryFn: fetchLikedUsers,
    enabled: modalOpened && !!user,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const [likesNumber, setLikesNumber] = useState<number>(initialLikeCount);
  const [isLiked, setIsLiked] = useState<boolean>(initialIsLiked);
  const isLikedRef = useRef(isLiked);

  useEffect(() => {
    isLikedRef.current = isLiked;
  }, [isLiked]);

  const mutation = useMutation({
    mutationFn: ({ commentId }: { commentId: number }) =>
      toggleCommentLike(commentId),
    onMutate: async () => {
      if (!user) return;
      const previousLikesNumber = likesNumber;
      const previousIsLiked = isLiked;
      const previousLikedUsers = likedUsers;
      setLikesNumber((prev) => (previousIsLiked ? prev - 1 : prev + 1));
      setIsLiked((prev) => !prev);
      if (previousLikedUsers && user) {
        queryClient.setQueryData<LikedUser[]>(
          ['commentLikedUsers', comment.id],
          (old) =>
            previousIsLiked
              ? old!.filter((u) => u.id !== user.id)
              : [...old!.filter((u) => u.id !== user.id), user],
        );
      }
      return {
        previousLikesNumber,
        previousIsLiked,
        previousLikedUsers,
      };
    },
    onError: (err, variables, context) => {
      if (context) {
        setIsLiked(context.previousIsLiked);
        setLikesNumber(context.previousLikesNumber);
        if (context.previousLikedUsers) {
          queryClient.setQueryData<LikedUser[]>(
            ['commentLikedUsers', comment.id],
            context.previousLikedUsers,
          );
        }
      }
    },
  });

  const handleLikeClick = () => {
    if (!user || mutation.isPending) return;
    mutation.mutate({ commentId: comment.id });
  };

  return {
    likedUsers,
    likesNumber,
    isLiked,
    handleLikeClick,
    isLoading,
    error,
    isPending: mutation.isPending,
  };
};
