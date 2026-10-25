import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiResponse } from '@/types/response';
import { useContext } from 'react';
import { AuthContext } from '../../layout/AuthWrapper';
import type { CommentRow } from '@/db/queries/comments';
import { useCommentCache } from './useCommentCache';

export type LikedUser = {
  id: number;
  username: string;
  pfp: string | null;
  pfpPreviewHash: string | null;
  pfpStorageVersion: 1 | 2;
};

const fetchLikedUsers = async (commentId: number): Promise<LikedUser[]> => {
  const res = await fetch(`/api/v1/comments/${commentId}/likes`).then(
    (r) => r.json() as Promise<ApiResponse<LikedUser[]>>,
  );
  return res?.data ?? [];
};

// The endpoint toggles, the response tells which way it went.
const toggleCommentLike = async (commentId: number) => {
  const res = await fetch(`/api/v1/comments/${commentId}/like`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to update like');
  const { data } = (await res.json()) as ApiResponse<{
    action: 'removed' | 'added';
  }>;
  return data?.action === 'added';
};

/**
 * Like state is read from the comment itself (`isLiked`, `likeCount`), so
 * every copy follows the cache. Toggling updates the cache right away and
 * settles on the server's answer. Requests for one comment run in order.
 */
export const useCommentLikes = (
  comment: CommentRow,
  likedUsersOpen: boolean,
) => {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();
  const { setCommentLiked } = useCommentCache();

  const likedUsersQuery = useQuery({
    queryKey: ['commentLikedUsers', comment.id],
    queryFn: () => fetchLikedUsers(comment.id),
    enabled: likedUsersOpen && !!user,
  });

  const mutation = useMutation({
    scope: { id: `comment-like-${comment.id}` },
    mutationFn: (_liked: boolean) => toggleCommentLike(comment.id),
    onMutate: (liked) => setCommentLiked(comment.id, liked),
    onSuccess: (isLiked) => setCommentLiked(comment.id, isLiked),
    onError: (_error, liked) => setCommentLiked(comment.id, !liked),
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: ['commentLikedUsers', comment.id],
      }),
  });

  const toggleLike = () => {
    if (user) mutation.mutate(!comment.isLiked);
  };

  return {
    likedUsers: likedUsersQuery.data ?? null,
    isLoading: likedUsersQuery.isLoading,
    error: likedUsersQuery.error,
    toggleLike,
  };
};
