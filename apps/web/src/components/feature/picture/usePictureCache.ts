'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  fetchPicture,
  pictureKey,
  type PictureEntryData,
  type PictureKey,
  type PictureListData,
} from './pictureQueries';

type PicturePatch = Partial<PictureEntryData>;

/**
 * Applies local mutations (likes, removals, highlight votes...) to every
 * cached copy of a picture. The cache is the only source of picture state, so
 * feeds, the modal and picture pages all follow it.
 *
 * Each update reads the copy it patches and returns null when there is
 * nothing to change, which also keeps repeated calls from stacking up.
 */
export function usePictureCache() {
  const queryClient = useQueryClient();

  return useMemo(() => {
    const patchPicture = (
      find: (pic: PictureEntryData) => boolean,
      update: (pic: PictureEntryData) => PicturePatch | null,
    ) => {
      const apply = (pic: PictureEntryData) => {
        if (!find(pic)) return pic;
        const patch = update(pic);
        return patch ? { ...pic, ...patch } : pic;
      };

      queryClient.setQueriesData<PictureListData>(
        { queryKey: ['pictures'] },
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              data: page.data.map(apply),
            })),
          },
      );
      queryClient.setQueriesData<PictureEntryData | null>(
        { queryKey: ['picture'] },
        (old) => old && apply(old),
      );
    };

    return {
      /**
       * Refetches feeds, pictures and their neighbours after a change that
       * can move pictures between feeds (uploads, edits, screening, highlight
       * decisions).
       */
      invalidatePictures: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey: ['pictures'] }),
          queryClient.invalidateQueries({ queryKey: ['picture'] }),
          queryClient.invalidateQueries({ queryKey: ['pictureNeighbours'] }),
        ]),

      /** Replaces every copy with the server's, e.g. while it is processing. */
      refreshPicture: async (key: PictureKey) => {
        const fresh = await fetchPicture(key);
        if (fresh)
          patchPicture(
            (pic) => pictureKey(pic) === key,
            () => fresh,
          );
      },

      addComment: (id: number) =>
        patchPicture(
          (pic) => pic.id === id,
          (pic) => ({ commentCount: pic.commentCount + 1 }),
        ),

      updateLikes: (id: number, isLiked: boolean) =>
        patchPicture(
          (pic) => pic.id === id,
          (pic) =>
            pic.isLiked === isLiked
              ? null
              : {
                  isLiked,
                  likeCount: isLiked ? pic.likeCount + 1 : pic.likeCount - 1,
                },
        ),

      removePicture: (previewUuid: string) =>
        patchPicture(
          (pic) => pic.previewUuid === previewUuid,
          () => ({ isRemoved: true }),
        ),

      dequeuePicture: (previewUuid: string) =>
        patchPicture(
          (pic) => pic.previewUuid === previewUuid,
          () => ({
            status: 'draft',
            queuePosition: null,
            screeningResponsible: null,
          }),
        ),

      updateHighlightVote: (id: number, vote: 'for' | 'against') =>
        patchPicture(
          (pic) => pic.id === id,
          (pic) => {
            const prevVote = pic.currentModeratorHighlightVote;
            if (prevVote === vote) return null;
            return {
              highlightStatus: pic.highlightStatus ?? 'submitted',
              currentModeratorHighlightVote: vote,
              highlightVotesFor:
                pic.highlightVotesFor -
                (prevVote === 'for' ? 1 : 0) +
                (vote === 'for' ? 1 : 0),
              highlightVotesAgainst:
                pic.highlightVotesAgainst -
                (prevVote === 'against' ? 1 : 0) +
                (vote === 'against' ? 1 : 0),
            };
          },
        ),

      updateHighlightDecision: (
        id: number,
        decision: 'highlighted' | 'declined',
      ) =>
        patchPicture(
          (pic) => pic.id === id,
          () => ({ highlightStatus: decision }),
        ),
    };
  }, [queryClient]);
}
