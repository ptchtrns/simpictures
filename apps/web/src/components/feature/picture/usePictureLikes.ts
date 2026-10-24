import {
  useQuery,
  useMutation,
  QueryFunctionContext,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiResponse } from '@/types/response';
import { useContext, useState, useRef, useEffect } from 'react';
import { AuthContext } from '../../layout/AuthWrapper';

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
  const [, pictureId] = queryKey as [string, number];
  const res = await fetch(`/api/v1/pictures/${pictureId}/likes`).then(
    (r) => r.json() as Promise<ApiResponse<LikedUser[]>>,
  );
  return res?.data ?? [];
};

// Toggle like function that returns what action was performed
const toggleLike = async (
  pictureId: number,
  currentlyLiked: boolean,
): Promise<'added' | 'removed'> => {
  if (currentlyLiked) {
    await fetch(`/api/v1/pictures/${pictureId}/likes`, { method: 'DELETE' });
    return 'removed';
  } else {
    await fetch(`/api/v1/pictures/${pictureId}/likes`, { method: 'POST' });
    return 'added';
  }
};

export const usePictureLikes = (
  pictureId: number,
  initialLikeCount: number,
  initialIsLiked: boolean,
  modalOpened: boolean,
  onLikeToggled?: (id: number, isLiked: boolean) => void,
) => {
  const { user } = useContext(AuthContext);

  const queryClient = useQueryClient();

  const {
    data: likedUsers = null,
    isLoading,
    error,
  } = useQuery<LikedUser[]>({
    queryKey: ['likedUsers', pictureId],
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

  // Follow the cached picture when another copy of it gets liked or refetched.
  const [synced, setSynced] = useState({ initialLikeCount, initialIsLiked });
  if (
    synced.initialLikeCount !== initialLikeCount ||
    synced.initialIsLiked !== initialIsLiked
  ) {
    setSynced({ initialLikeCount, initialIsLiked });
    setLikesNumber(initialLikeCount);
    setIsLiked(initialIsLiked);
  }
  const isLikedRef = useRef(isLiked);

  useEffect(() => {
    isLikedRef.current = isLiked;
  }, [isLiked]);

  // Mutation for toggling like
  const mutation = useMutation({
    mutationFn: ({
      pictureId,
      currentlyLiked,
    }: {
      pictureId: number;
      currentlyLiked: boolean;
    }) => toggleLike(pictureId, currentlyLiked),
    onMutate: async () => {
      if (!user) return;
      const previousLikesNumber = likesNumber;
      const previousIsLiked = isLiked;
      const previousLikedUsers = likedUsers;
      setLikesNumber((prev) => (previousIsLiked ? prev - 1 : prev + 1));
      setIsLiked((prev) => !prev);
      onLikeToggled?.(pictureId, !previousIsLiked);
      if (previousLikedUsers && user) {
        queryClient.setQueryData<LikedUser[]>(
          ['likedUsers', pictureId],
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
        onLikeToggled?.(pictureId, context.previousIsLiked);
        if (context.previousLikedUsers) {
          queryClient.setQueryData<LikedUser[]>(
            ['likedUsers', variables.pictureId],
            context.previousLikedUsers,
          );
        }
      }
    },
  });

  const handleLikeClick = () => {
    if (!user) return;
    mutation.mutate({ pictureId, currentlyLiked: isLikedRef.current });
  };

  return {
    likedUsers,
    likesNumber,
    isLiked,
    handleLikeClick,
    isLoading,
    error,
  };
};
