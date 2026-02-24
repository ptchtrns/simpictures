"use client";

import { pgFullPicture } from "@/app/types/data/pgPicture";
import axios from "axios";
import { useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { PicturesFilter } from "@/app/api/v1/pictures/route";

// ─── Types ────────────────────────────────────────────────────────────────────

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
  moderation_status: "rejected" | null;
};

export type PictureEntry = {
  data: pgFullPicture;
  prev: pgFullPicture | null;
  next: pgFullPicture | null;
};

export type PictureById = Record<number | string, PictureEntry>;

type ListStyle = "list" | "masonry";

type PictureListContextType = {
  pictureListItems: PictureListItem[];
  pictureById: PictureById;
  orderedPictures: pgFullPicture[];
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  resetList: () => void;
  listStyle: ListStyle;
  setListStyle: Dispatch<SetStateAction<ListStyle>>;
  filter: PicturesFilter;
  setFilter: Dispatch<SetStateAction<PicturesFilter>>;
  originUrl: string;
  setOriginUrl: Dispatch<SetStateAction<string>>;
};

type PictureListResponse = {
  data: PictureListItem[];
  cursor: string | null;
};

// ─── Context ──────────────────────────────────────────────────────────────────

export const PictureListContext = createContext<PictureListContextType | null>(null);

export const usePictureList = () => {
  const ctx = useContext(PictureListContext);
  if (!ctx) throw new Error("usePictureList must be used inside PictureListProvider");
  return ctx;
};

// ─── API helpers ──────────────────────────────────────────────────────────────

const fetchPictureList = async ({
  cursor,
  filter,
}: {
  cursor?: string;
  filter: PicturesFilter;
}): Promise<PictureListResponse> => {
  const { data } = await axios.get<PictureListResponse>("/api/v1/pictures", {
    params: {
      cursor,
      sort_by: "created_at",
      status: filter.status,
      user_id: filter.user_id,
    },
  });
  return data;
};

const fetchPictureDetails = async (ids: number[]): Promise<pgFullPicture[]> => {
  const { data } = await axios.get<pgFullPicture[]>("/api/v1/pictures/fetch", {
    params: { id: ids },
    paramsSerializer: { indexes: null },
  });
  return data;
};

/** Returns the lookup key used in `pictureById` for a given picture. */
const pictureKey = (pic: pgFullPicture): number | string =>
  pic.is_published ? pic.id : pic.preview_uuid;

/** Reads / writes the list-style preference from localStorage. */
const readStoredListStyle = (): ListStyle => {
  if (typeof window === "undefined") return "masonry";
  const stored = window.localStorage.getItem("pictureListStyle");
  return stored === "list" || stored === "masonry" ? stored : "masonry";
};

// ─── Hook: full-detail side-fetch ─────────────────────────────────────────────

/**
 * Given the flat list of preview items, fetches full picture details for any
 * IDs not yet in the cache, then stitches prev/next links across the ordered list.
 */
function usePictureDetails(listItems: PictureListItem[]) {
  const [pictureById, setPictureById] = useState<PictureById>({});
  const [orderedPictures, setOrderedPictures] = useState<pgFullPicture[]>([]);

  // Keep a ref mirror of orderedPictures so the async .then() callback can
  // read the latest value without closing over a stale snapshot.
  const fetchedIds = useRef<Set<number>>(new Set());
  const orderedPicturesRef = useRef<pgFullPicture[]>([]);

  useEffect(() => {
    const idsToFetch = listItems
      .map((item) => item.id)
      .filter((id) => !fetchedIds.current.has(id));

    if (idsToFetch.length === 0) return;

    // Mark as in-flight immediately to prevent duplicate fetches.
    idsToFetch.forEach((id) => fetchedIds.current.add(id));

    fetchPictureDetails(idsToFetch)
      .then((newPics) => {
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
          ])
        );

        orderedPicturesRef.current = combined;
        setOrderedPictures(combined);
        setPictureById(newById);
      })
      .catch(console.error);
  }, [listItems]);

  const reset = () => {
    orderedPicturesRef.current = [];
    setPictureById({});
    setOrderedPictures([]);
    fetchedIds.current.clear();
  };

  return { pictureById, orderedPictures, reset };
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export const PictureListProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<PicturesFilter>({});
  const [originUrl, setOriginUrl] = useState<string>("");
  const [listStyle, setListStyle] = useState<ListStyle>(readStoredListStyle);

  // Persist list-style preference (skip the initial render).
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    localStorage.setItem("pictureListStyle", listStyle);
  }, [listStyle]);

  // Paginated preview list.
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["pictures", filter],
      queryFn: ({ pageParam }: { pageParam?: string }) =>
        fetchPictureList({ cursor: pageParam, filter }),
      initialPageParam: undefined,
      getNextPageParam: (lastPage) => lastPage.cursor ?? undefined,
    });

  const pictureListItems = data?.pages.flatMap((page) => page.data) ?? [];

  // Full-detail side-fetch + prev/next graph.
  const { pictureById, orderedPictures, reset: resetDetails } =
    usePictureDetails(pictureListItems);

  // Reset everything — details cache, ordered list, and the query cache.
  const resetList = () => {
    resetDetails();
    queryClient.resetQueries({ queryKey: ["pictures"] });
  };

  // When the filter changes, clear stale detail state so we don't mix results.
  useEffect(() => {
    resetDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  return (
    <PictureListContext.Provider
      value={{
        pictureListItems,
        pictureById,
        orderedPictures,
        fetchNextPage,
        hasNextPage: !!hasNextPage,
        isFetchingNextPage,
        resetList,
        listStyle,
        setListStyle,
        filter,
        setFilter,
        originUrl,
        setOriginUrl,
      }}
    >
      {children}
    </PictureListContext.Provider>
  );
};