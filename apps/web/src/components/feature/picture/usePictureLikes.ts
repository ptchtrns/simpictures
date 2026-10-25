import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiResponse } from '@/types/response';
import { useContext } from 'react';
import { AuthContext } from '../../layout/AuthWrapper';
import { usePictureCache } from './usePictureCache';
import type { PictureEntryData } from './pictureQueries';

export type LikedUser = {
  id: number;
  username: string;
  pfp: string | null;
  pfpPreviewHash: string | null;
  pfpStorageVersion: 1 | 2;
};

const likesUrl = (pictureId: number) => `/api/v1/pictures/${pictureId}/likes`;

const fetchLikedUsers = async (pictureId: number): Promise<LikedUser[]> => {
  const res = await fetch(likesUrl(pictureId)).then(
    (r) => r.json() as Promise<ApiResponse<LikedUser[]>>,
  );
  return res?.data ?? [];
};

const setLiked = async (pictureId: number, liked: boolean) => {
  const res = await fetch(likesUrl(pictureId), {
    method: liked ? 'POST' : 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to update like');
};

/**
 * Like state is read from the picture itself (`isLiked`, `likeCount`), so
 * every copy follows the cache. Toggling updates the cache right away and
 * rolls back if the request fails. Requests for one picture run in order.
 */
export const usePictureLikes = (
  picture: PictureEntryData,
  likedUsersOpen: boolean,
) => {
  const { user } = useContext(AuthContext);
  const queryClient = useQueryClient();
  const { updateLikes } = usePictureCache();

  const likedUsersQuery = useQuery({
    queryKey: ['likedUsers', picture.id],
    queryFn: () => fetchLikedUsers(picture.id),
    enabled: likedUsersOpen && !!user,
  });

  const mutation = useMutation({
    scope: { id: `picture-like-${picture.id}` },
    mutationFn: (liked: boolean) => setLiked(picture.id, liked),
    onMutate: (liked) => updateLikes(picture.id, liked),
    onError: (_error, liked) => updateLikes(picture.id, !liked),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ['likedUsers', picture.id] }),
  });

  const toggleLike = () => {
    if (user) mutation.mutate(!picture.isLiked);
  };

  return {
    likedUsers: likedUsersQuery.data ?? null,
    isLoading: likedUsersQuery.isLoading,
    error: likedUsersQuery.error,
    toggleLike,
  };
};
