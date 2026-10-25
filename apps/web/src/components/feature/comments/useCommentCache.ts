'use client';

import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { CommentRow } from '@/db/queries/comments';

type CommentListData = InfiniteData<{ data: CommentRow[] }, unknown>;

/**
 * Applies local mutations (likes, deletes) to every cached copy of a comment.
 * The cache is the only source of comment state, so a comment looks the same
 * wherever its picture is shown and after navigating back to it.
 */
export function useCommentCache() {
  const queryClient = useQueryClient();

  return useMemo(() => {
    const patchComment = (
      id: number,
      update: (comment: CommentRow) => Partial<CommentRow> | null,
    ) => {
      queryClient.setQueriesData<CommentListData>(
        { queryKey: ['comments'] },
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              data: page.data.map((comment) => {
                if (comment.id !== id) return comment;
                const patch = update(comment);
                return patch ? { ...comment, ...patch } : comment;
              }),
            })),
          },
      );
    };

    return {
      setCommentLiked: (id: number, isLiked: boolean) =>
        patchComment(id, (comment) =>
          comment.isLiked === isLiked
            ? null
            : {
                isLiked,
                likeCount: Number(comment.likeCount) + (isLiked ? 1 : -1),
              },
        ),

      deleteComment: (id: number) =>
        patchComment(id, () => ({
          isDeleted: true,
          content: '',
          updatedAt: null,
        })),
    };
  }, [queryClient]);
}
