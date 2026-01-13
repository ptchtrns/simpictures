import { useQuery, useMutation, QueryFunctionContext, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ApiResponse } from "@/app/types/response";
import { useContext, useState, useRef, useEffect } from "react";
import { AuthContext } from "../auth/AuthWrapper";
import { debounce } from "@/lib/utils/debounce";

type LikedUser = {
  id: number;
  username: string;
  pfp: string;
  pfp_preview_hash: string;
};

// Fetch liked users
const fetchLikedUsers = async ({ queryKey }: QueryFunctionContext): Promise<LikedUser[]> => {
  const [, pictureId] = queryKey as [string, number];
  const res = await axios.get<ApiResponse<LikedUser[]>>(`/api/v1/pictures/${pictureId}/likes`);
  return res.data?.data ?? [];
};

// Toggle like function that returns what action was performed
const toggleLike = async (pictureId: number, currentlyLiked: boolean): Promise<"added" | "removed"> => {
  if (currentlyLiked) {
    await axios.delete(`/api/v1/pictures/${pictureId}/likes`);
    return "removed";
  } else {
    await axios.post(`/api/v1/pictures/${pictureId}/likes`);
    return "added";
  }
};

export const usePictureLikes = (
    pictureId: number,
    initialLikeCount: number,
    initialIsLiked: boolean,
    modalOpened: boolean,
) => {
    const { user } = useContext(AuthContext);

    const queryClient = useQueryClient();

    const { data: likedUsers = null, isLoading, error } = useQuery<LikedUser[]>({
        queryKey: ['likedUsers', pictureId],
        queryFn: fetchLikedUsers,
        enabled: modalOpened && !!user && Number.isFinite(pictureId),
        staleTime: Infinity,
        gcTime: Infinity,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });

    // Local state for optimistic UI
    const [likesNumber, setLikesNumber] = useState<number>(initialLikeCount);
    const [isLiked, setIsLiked] = useState<boolean>(initialIsLiked);
    const isLikedRef = useRef(isLiked);

    useEffect(() => {
        isLikedRef.current = isLiked;
    }, [isLiked]);

    // Mutation for toggling like
    const mutation = useMutation({
        mutationFn: ({ pictureId, currentlyLiked }: { pictureId: number; currentlyLiked: boolean }) => toggleLike(pictureId, currentlyLiked),
        onMutate: async () => {
            if (!user) return;
            const previousLikesNumber = likesNumber;
            const previousIsLiked = isLiked;
            const previousLikedUsers = likedUsers;
            setLikesNumber(prev => previousIsLiked ? prev - 1 : prev + 1);
            setIsLiked(prev => !prev);
            if (previousLikedUsers && user) {
                queryClient.setQueryData<LikedUser[]>(['likedUsers', pictureId], old =>
                    previousIsLiked
                        ? old!.filter(u => u.id !== user.id) // remove user if unliking
                        : [...old!, user] // add user if liking
                );
            }
            return { 
                previousLikesNumber,
                previousIsLiked,
                previousLikedUsers,
            };
        },
        onError: (err, variables, context) => {        
            // Rollback to previous state
            if (context) {
                setIsLiked(context.previousIsLiked);
                setLikesNumber(context.previousLikesNumber);
                if (context.previousLikedUsers) {
                    queryClient.setQueryData<LikedUser[]>(['likedUsers', variables.pictureId], context.previousLikedUsers);
                }
            }
        },
    });

    const debouncedMutate = useRef(
        () => debounce(() => {
            mutation.mutate({ pictureId, currentlyLiked: isLikedRef.current });
        }, 500, true));

    const handleLikeClick = () => {
        if (!user) return;
        debouncedMutate.current();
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