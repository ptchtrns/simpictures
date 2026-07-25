'use client';

import { pgFullPicture } from '@/types/data/pgPicture';
import { useMemo, useState } from 'react';

export type PictureEntry = {
  data: pgFullPicture;
  prev: pgFullPicture | null;
  next: pgFullPicture | null;
};

export type PictureById = Record<number | string, PictureEntry>;

type PicturePatch = Partial<pgFullPicture>;

const pictureKey = (pic: pgFullPicture): number | string =>
  pic.isPublished ? pic.id : pic.previewUuid;

/**
 * Applies local mutations (likes, cancellations, highlight votes...) on top of
 * the fetched pages and stitches prev/next links across the ordered list.
 *
 * The pictures themselves come from the list query — the server returns full
 * picture data for every page, so nothing is fetched here.
 */
export function usePictureDetails(pictures: pgFullPicture[]) {
  const [patches, setPatches] = useState<Record<number | string, PicturePatch>>(
    {},
  );

  const orderedPictures = useMemo(
    () =>
      pictures.map((pic) => {
        const patch = patches[pictureKey(pic)];
        return patch ? { ...pic, ...patch } : pic;
      }),
    [pictures, patches],
  );

  const pictureById = useMemo(
    () =>
      Object.fromEntries(
        orderedPictures.map((pic, index) => [
          pictureKey(pic),
          {
            data: pic,
            prev: index > 0 ? orderedPictures[index - 1] : null,
            next:
              index < orderedPictures.length - 1
                ? orderedPictures[index + 1]
                : null,
          },
        ]),
      ) as PictureById,
    [orderedPictures],
  );

  // The update below reads the picture as it currently stands (like counts,
  // previous vote), so it runs inside the state updater rather than over a
  // possibly stale render.
  const patchPicture = (
    find: (pic: pgFullPicture) => boolean,
    update: (pic: pgFullPicture) => PicturePatch | null,
  ) => {
    setPatches((prev) => {
      const pic = pictures.find(find);
      if (!pic) return prev;
      const key = pictureKey(pic);
      const patch = update({ ...pic, ...prev[key] });
      return patch ? { ...prev, [key]: { ...prev[key], ...patch } } : prev;
    });
  };

  const reset = () => setPatches({});

  const updateLikes = (id: number, isLiked: boolean) =>
    patchPicture(
      (pic) => pic.id === id,
      (pic) => ({
        isLiked,
        likeCount: isLiked ? pic.likeCount + 1 : pic.likeCount - 1,
      }),
    );

  const cancelPicture = (key: number | string) =>
    patchPicture(
      (pic) => pictureKey(pic) === key,
      () => ({ isCancelled: true }),
    );

  const markWatermarked = (key: number | string) =>
    patchPicture(
      (pic) => pictureKey(pic) === key,
      () => ({ watermark: {} }),
    );

  const updateHighlightVote = (id: number, vote: 'for' | 'against') =>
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
    );

  const updateHighlightDecision = (
    id: number,
    decision: 'highlighted' | 'declined',
  ) =>
    patchPicture(
      (pic) => pic.id === id,
      () => ({ highlightStatus: decision }),
    );

  return {
    pictureById,
    orderedPictures,
    reset,
    updateLikes,
    cancelPicture,
    markWatermarked,
    updateHighlightVote,
    updateHighlightDecision,
  };
}
