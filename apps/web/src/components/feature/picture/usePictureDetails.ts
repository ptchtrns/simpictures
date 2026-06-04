'use client';

import { pgFullPicture } from '@/app/types/data/pgPicture';
import { useEffect, useRef, useState } from 'react';

export type PictureListItem = {
  id: number;
  preview_uuid: string;
  is_published: boolean;
  user_id?: number;
  image: string;
  aspect_ratio: string;
  preview_hash: string;
  username: string;
  pfp_preview_hash: string;
  pfp: string;
  created_at: Date;
  aircraft_registration: string;
  aircraft_code: string;
  location_prefix: string;
  location_airport_icao: string | null;
  location_string: string | null;
  is_highlighted: boolean;
  moderation_status: 'rejected' | 'processing' | null;
  storage_version: 1 | 2;
  is_cancelled?: boolean;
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
  pic.is_published ? pic.id : pic.preview_uuid;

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
            is_liked: isLiked,
            like_count: isLiked ? pic.like_count + 1 : pic.like_count - 1,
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
      pictureKey(pic) !== key ? pic : { ...pic, is_cancelled: true };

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

  return { pictureById, orderedPictures, reset, updateLikes, cancelPicture };
}
