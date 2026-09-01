'use client';

import type { PictureRow } from '@/db/queries/pictures';
import { useCallback, useMemo, useState } from 'react';

/** A picture row plus UI-only local mutations that never come from the server. */
export type PictureEntryData = PictureRow & { isRemoved?: boolean };

export type PictureEntry = {
  data: PictureEntryData;
  prev: PictureEntryData | null;
  next: PictureEntryData | null;
};

export type PictureById = Record<number | string, PictureEntry>;

type PicturePatch = Partial<PictureEntryData>;

const pictureKey = (pic: PictureEntryData): number | string =>
  pic.status === 'accepted' ? pic.id : pic.previewUuid;

/**
 * Applies local mutations (likes, removals, highlight votes...) on top of
 * the fetched pages and stitches prev/next links across the ordered list.
 *
 * The pictures themselves come from the list query — the server returns full
 * picture data for every page, so nothing is fetched here.
 */
export function usePictureDetails(pictures: PictureRow[]) {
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
  const patchPicture = useCallback(
    (
      find: (pic: PictureEntryData) => boolean,
      update: (pic: PictureEntryData) => PicturePatch | null,
    ) => {
      setPatches((prev) => {
        const pic = pictures.find(find);
        if (!pic) return prev;
        const key = pictureKey(pic);
        const patch = update({ ...pic, ...prev[key] });
        return patch ? { ...prev, [key]: { ...prev[key], ...patch } } : prev;
      });
    },
    [pictures],
  );

  const reset = useCallback(() => setPatches({}), []);

  const updateLikes = useCallback(
    (id: number, isLiked: boolean) =>
      patchPicture(
        (pic) => pic.id === id,
        (pic) => ({
          isLiked,
          likeCount: isLiked ? pic.likeCount + 1 : pic.likeCount - 1,
        }),
      ),
    [patchPicture],
  );

  const removePicture = useCallback(
    (key: number | string) =>
      patchPicture(
        (pic) => pictureKey(pic) === key,
        () => ({ isRemoved: true }),
      ),
    [patchPicture],
  );

  const dequeuePicture = useCallback(
    (key: number | string) =>
      patchPicture(
        (pic) => pictureKey(pic) === key,
        () => ({
          status: 'draft',
          queuePosition: null,
          screeningResponsible: null,
        }),
      ),
    [patchPicture],
  );

  const updateHighlightVote = useCallback(
    (id: number, vote: 'for' | 'against') =>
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
    [patchPicture],
  );

  const updateHighlightDecision = useCallback(
    (id: number, decision: 'highlighted' | 'declined') =>
      patchPicture(
        (pic) => pic.id === id,
        () => ({ highlightStatus: decision }),
      ),
    [patchPicture],
  );

  return {
    pictureById,
    orderedPictures,
    reset,
    updateLikes,
    removePicture,
    dequeuePicture,
    updateHighlightVote,
    updateHighlightDecision,
  };
}
