import { useQuery, useMutation, useQueryClient, QueryFunctionContext } from "@tanstack/react-query";
import axios from "axios";
import { ApiResponse } from "@/app/types/response";
import { useContext, useState, useRef, useCallback, useEffect } from "react";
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
  const res = await axios.get<ApiResponse<LikedUser[]>>(`/api/v1/picture/${pictureId}/likes`);
  return res.data?.data ?? [];
};

// Toggle like mutation
const toggleLike = async (pictureId: number) => {
  const res = await axios.post<ApiResponse<{ action: "added" | "removed" }>>(
    `/api/v1/picture/${pictureId}/likes`
  );
  if (res.status !== 200) throw new Error("Failed to toggle like");
  return res.data.data?.action;
};

export const usePictureLikes = (
    pictureId: number,
    initialLikeCount: number,
    initialIsLiked: boolean,
    userExists: boolean
) => {
    const { user } = useContext(AuthContext);
    const queryClient = useQueryClient();

    // Fetch liked users
    const { data: likedUsers = [], isLoading, error } = useQuery<LikedUser[]>({
        queryKey: ['likedUsers', pictureId],
        queryFn: fetchLikedUsers,
        enabled: userExists && Number.isFinite(pictureId),
    });

    // Local state for optimistic UI
    const [likesNumber, setLikesNumber] = useState<number>(initialLikeCount);
    const [isLiked, setIsLiked] = useState<boolean>(initialIsLiked);
    
    // Track if we're in the middle of an optimistic update
    const isOptimisticUpdate = useRef(false);
    
    // Ref to track current state for debounced function
    const isLikedRef = useRef(isLiked);
    isLikedRef.current = isLiked;

    // Sync local state with query data when it changes (from other browsers/users)
    // But don't override during optimistic updates or while loading
    useEffect(() => {
        if (!isOptimisticUpdate.current && !isLoading && likedUsers.length >= 0) {
        const userLiked = user ? likedUsers.some(u => u.id === user.id) : false;
        setIsLiked(userLiked);
        setLikesNumber(likedUsers.length);
        }
    }, [likedUsers, user, isLoading]);

    // Helper to update likes
    const updateLikes = useCallback((action: "add" | "remove", flip = false) => {
        if (!user) return;
        
        const delta = flip ? 2 : 1;
        setLikesNumber(prev => action === "add" ? prev + delta : prev - delta);
        setIsLiked(action === "add");

        queryClient.setQueryData<LikedUser[]>(['likedUsers', pictureId], old => {
        if (!old) return old;
        
        const currentUser = {
            id: user.id,
            username: user.username,
            pfp: user.pfp,
            pfp_preview_hash: user.pfp_preview_hash,
        };

        if (action === "add") {
            // Remove user if exists, then add (ensures no duplicates)
            return [...old.filter(u => u.id !== currentUser.id), currentUser];
        } else {
            // Remove user
            return old.filter(u => u.id !== currentUser.id);
        }
        });
    }, [user, queryClient, pictureId]);

    // Mutation for toggling like
    const mutation = useMutation({
        mutationFn: () => toggleLike(pictureId),
        onMutate: async () => {
        if (!userExists || !user) return;

        // Mark that we're doing an optimistic update
        isOptimisticUpdate.current = true;

        // Cancel outgoing refetches
        await queryClient.cancelQueries({ queryKey: ['likedUsers', pictureId] });

        // Snapshot current state
        const previousLikedUsers = queryClient.getQueryData<LikedUser[]>(['likedUsers', pictureId]);
        const previousIsLiked = isLikedRef.current;
        const previousLikesNumber = likesNumber;

        // Optimistic update based on current state
        const assumedIsLikeAdded = !previousIsLiked;
        updateLikes(assumedIsLikeAdded ? "add" : "remove");

        // Return context for rollback
        return { 
            previousLikedUsers, 
            previousIsLiked, 
            previousLikesNumber,
            assumedIsLikeAdded 
        };
        },
        onError: (err, variables, context) => {
        // Clear optimistic flag
        isOptimisticUpdate.current = false;
        
        // Rollback to previous state
        if (context) {
            setIsLiked(context.previousIsLiked);
            setLikesNumber(context.previousLikesNumber);
            queryClient.setQueryData(['likedUsers', pictureId], context.previousLikedUsers);
        }
        },
        onSuccess: (action, variables, context) => {
        // Check if server response matches our assumption
        if (context) {
            if (action === "added" && !context.assumedIsLikeAdded) {
            // We assumed remove, but server added - flip by +2
            updateLikes("add", true);
            } else if (action === "removed" && context.assumedIsLikeAdded) {
            // We assumed add, but server removed - flip by -2
            updateLikes("remove", true);
            }
        }
        
        // Refetch to ensure sync
        queryClient.invalidateQueries({ queryKey: ['likedUsers', pictureId] });
        },
        onSettled: () => {
        // Clear optimistic flag when mutation completes (success or error)
        isOptimisticUpdate.current = false;
        }
    });

    // Debounced handler
    const debouncedMutate = useRef(
        debounce(() => {
        if (userExists) {
            mutation.mutate();
        }
        }, 500, true)
    ).current;

    const handleLikeClick = () => {
        if (!userExists) return;
        debouncedMutate();
    };

    return { 
        likedUsers, 
        likesNumber, 
        isLiked, 
        handleLikeClick, 
        isLoading, 
        error 
    };
};