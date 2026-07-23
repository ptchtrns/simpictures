'use client';

import { pgFullPicture } from '@/types/data/pgPicture';
import type {
  PictureCategoryValue,
  PictureSubcategoryValue,
} from '@simpictures/shared';
import { useEffect, useRef, useState } from 'react';

export type PictureListItem = {
  id: number;
  previewUuid: string;
  isPublished: boolean;
  userId?: number;
  image: string;
  aspectRatio: string;
  previewHash: string;
  username: string;
  pfpPreviewHash: string;
  pfp: string;
  createdAt: Date;
  category: PictureCategoryValue | null;
  subcategory: PictureSubcategoryValue | null;
  aircraftName: string;
  flightsimName: string;
  aircraftRegistration: string;
  aircraftCode: string;
  locationPrefix: string;
  locationAirportIcao: string | null;
  locationString: string | null;
  highlightStatus: 'highlighted' | 'submitted' | 'declined' | null;
  screeningStatus: 'rejected' | 'processing' | null;
  storageVersion: 1 | 2;
  isCancelled?: boolean;
};

export type PictureEntry = {
  data: pgFullPicture;
  prev: pgFullPicture | null;
  next: pgFullPicture | null;
};

export type PictureById = Record<number | string, PictureEntry>;

const fetchPictureDetails = async (ids: number[]): Promise<pgFullPicture[]> => {
  const params = new URLSearchParams();
  ids.forEach((id) => params.append('id', String(id)));
  return fetch(`/api/v1/pictures/fetch?${params}`).then((r) =>
    r.json(),
  ) as Promise<pgFullPicture[]>;
};

const pictureKey = (pic: pgFullPicture): number | string =>
  pic.isPublished ? pic.id : pic.previewUuid;

/**
 * Given the flat list of preview items, fetches full picture details for any
 * IDs not yet in the cache, then stitches prev/next links across the ordered list.
 */
export function usePictureDetails(listItems: PictureListItem[]) {
  const [pictureById, setPictureById] = useState<PictureById>({});
  const [orderedPictures, setOrderedPictures] = useState<pgFullPicture[]>([]);

  // Keep a ref mirror of orderedPictures so the async .then() callback can
  // read the latest value without closing over a stale snapshot.
  const fetchedIds = useRef<Set<number>>(new Set());
  const orderedPicturesRef = useRef<pgFullPicture[]>([]);
  const generationRef = useRef(0);

  useEffect(() => {
    const idsToFetch = listItems
      .map((item) => item.id)
      .filter((id) => !fetchedIds.current.has(id));

    if (idsToFetch.length === 0) return;

    // Mark as in-flight immediately to prevent duplicate fetches.
    idsToFetch.forEach((id) => fetchedIds.current.add(id));

    const generation = generationRef.current;

    fetchPictureDetails(idsToFetch)
      .then((newPics) => {
        if (generationRef.current !== generation) return;

        // Read the current ordered list synchronously from the ref — no stale
        // closure, no nested setState calls.
        const combined = [...orderedPicturesRef.current, ...newPics];

        // Rebuild the full prev/next graph over the combined list in one pass.
        const newById: PictureById = Object.fromEntries(
          combined.map((pic, index) => [
            pictureKey(pic),
            {
              data: pic,
              prev: index > 0 ? combined[index - 1] : null,
              next: index < combined.length - 1 ? combined[index + 1] : null,
            },
          ]),
        );

        orderedPicturesRef.current = combined;
        setOrderedPictures(combined);
        setPictureById(newById);
      })
      .catch(console.error);
  }, [listItems]);

  const reset = () => {
    generationRef.current += 1;
    orderedPicturesRef.current = [];
    setPictureById({});
    setOrderedPictures([]);
    fetchedIds.current.clear();
  };

  const updateLikes = (id: number, isLiked: boolean) => {
    const patch = (pic: pgFullPicture): pgFullPicture =>
      pic.id !== id
        ? pic
        : {
            ...pic,
            isLiked: isLiked,
            likeCount: isLiked ? pic.likeCount + 1 : pic.likeCount - 1,
          };

    const newOrdered = orderedPicturesRef.current.map(patch);
    orderedPicturesRef.current = newOrdered;
    setOrderedPictures(newOrdered);
    setPictureById((prev) => {
      const updated: PictureById = {};
      for (const [key, entry] of Object.entries(prev)) {
        updated[key] = { ...entry, data: patch(entry.data) };
      }
      return updated;
    });
  };

  const cancelPicture = (key: number | string) => {
    const patch = (pic: pgFullPicture): pgFullPicture =>
      pictureKey(pic) !== key ? pic : { ...pic, isCancelled: true };

    const newOrdered = orderedPicturesRef.current.map(patch);
    orderedPicturesRef.current = newOrdered;
    setOrderedPictures(newOrdered);
    setPictureById((prev) => {
      const updated: PictureById = {};
      for (const [k, entry] of Object.entries(prev)) {
        updated[k] = { ...entry, data: patch(entry.data) };
      }
      return updated;
    });
  };

  const markWatermarked = (key: number | string) => {
    const patch = (pic: pgFullPicture): pgFullPicture =>
      pictureKey(pic) !== key ? pic : { ...pic, watermark: {} };

    const newOrdered = orderedPicturesRef.current.map(patch);
    orderedPicturesRef.current = newOrdered;
    setOrderedPictures(newOrdered);
    setPictureById((prev) => {
      const updated: PictureById = {};
      for (const [k, entry] of Object.entries(prev)) {
        updated[k] = { ...entry, data: patch(entry.data) };
      }
      return updated;
    });
  };

  const updateHighlightVote = (id: number, vote: 'for' | 'against') => {
    const patch = (pic: pgFullPicture): pgFullPicture => {
      if (pic.id !== id) return pic;
      const prevVote = pic.currentModeratorHighlightVote;
      if (prevVote === vote) return pic;
      return {
        ...pic,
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
    };

    const newOrdered = orderedPicturesRef.current.map(patch);
    orderedPicturesRef.current = newOrdered;
    setOrderedPictures(newOrdered);
    setPictureById((prev) => {
      const updated: PictureById = {};
      for (const [k, entry] of Object.entries(prev)) {
        updated[k] = { ...entry, data: patch(entry.data) };
      }
      return updated;
    });
  };

  const updateHighlightDecision = (
    id: number,
    decision: 'highlighted' | 'declined',
  ) => {
    const patch = (pic: pgFullPicture): pgFullPicture =>
      pic.id !== id ? pic : { ...pic, highlightStatus: decision };

    const newOrdered = orderedPicturesRef.current.map(patch);
    orderedPicturesRef.current = newOrdered;
    setOrderedPictures(newOrdered);
    setPictureById((prev) => {
      const updated: PictureById = {};
      for (const [k, entry] of Object.entries(prev)) {
        updated[k] = { ...entry, data: patch(entry.data) };
      }
      return updated;
    });
  };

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
