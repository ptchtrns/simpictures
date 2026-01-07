"use client";

import { pgFullPicture } from "@/app/types/data/pgPicture";
import axios from "axios";
import { useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { createContext, Dispatch, ReactNode, SetStateAction, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { usePictureMetadata } from "./usePictureMetadata";
import { MetadataObject } from "@/lib/utils/setMetadata";
import { PicturesFilter } from "@/app/api/v1/pictures/route";

type PictureListItem = {
  id: number;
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
  preview_uuid: string;
};

export type PictureById = Record<number, { data: pgFullPicture, prev: pgFullPicture | null, next: pgFullPicture | null }>;

type PictureListContextType = {
  pictureListItems: PictureListItem[];
  pictureById: PictureById;
  orderedPictures: pgFullPicture[];
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  resetList: () => void;
  originUrl: string;
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
  goToPrev: () => void;
  goToNext: () => void;
  filter: PicturesFilter;
  setFilter: Dispatch<SetStateAction<PicturesFilter>>;
};

type PictureListResponse = {
  data: PictureListItem[];
  cursor: string | null;
};

export const PictureListContext = createContext<PictureListContextType | null>(null);

export const usePictureList = () => {
  const ctx = useContext(PictureListContext);
  if (!ctx) throw new Error("usePictureList must be used inside PictureListProvider");
  return ctx;
};

const fetchPictureList = async ({ cursor, filter }: { cursor?: string, filter: PicturesFilter }) => {
  const res = await axios.get<PictureListResponse>("/api/v1/pictures", {
    params: { cursor, sort_by: "created_at", status: filter.status, user_id: filter.user_id },
  });
  return res.data;
};

export const PictureListProvider = ({ children, initialMetadata, initialFilter }: { children: ReactNode, initialMetadata: MetadataObject, initialFilter: PicturesFilter }) => {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const router = useRouter();
  const originUrlRef = useRef<string>(pathname);
  const params = useParams();
  const id: number | null = Number(params.id) ?? null;
  const [pictureById, setPictureById] = useState<PictureById>({});
  const [orderedPictures, setOrderedPictures] = useState<pgFullPicture[]>([]);
  const [filter, setFilter] = useState<PicturesFilter>(initialFilter);
  const firstRender = useRef(true);

  const [listStyle, setListStyle] = useState<"list" | "masonry">(() => {
    if (typeof window === "undefined") {
      return "masonry";
    }

    const stored = window.localStorage.getItem("pictureListStyle");
    return stored === "list" || stored === "masonry" ? stored : "masonry";
  });

  useEffect(() => {
    console.log("mount!", firstRender.current, originUrlRef);
    return () => console.log("unmount!", firstRender.current, originUrlRef);
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false; // skip the first run
      return;
    }

    if (listStyle === "masonry")
      localStorage.setItem("pictureListStyle", "masonry");
    else if (listStyle === "list")
      localStorage.setItem("pictureListStyle", "list");
  }, [listStyle]);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['pictures', filter],
    queryFn: ({ pageParam }: { pageParam?: string }) =>
      fetchPictureList({ cursor: pageParam, filter }),
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.cursor ?? undefined,
  });

  useEffect(() => {
    if (!data) return;

    // Flatten all pages into one array
    const allItems = data.pages.flatMap(page => page.data);

    // Extract IDs we haven’t fetched full data for
    const idsToFetch = allItems
      .map(item => item.id)
      .filter(id => !pictureById[id]);

    if (idsToFetch.length === 0) return;

    // Fetch full data
    axios.get<pgFullPicture[]>('/api/v1/pictures/fetch',
      {
        params: { id: idsToFetch },
        paramsSerializer: { indexes: null }
      }
    )
      .then(res => {
        const newDetails = res.data.reduce((acc, pic, index, array) => {
        // Determine prev
        let prev: pgFullPicture | null = null;
        if (index === 0 && orderedPictures.length > 0) {
          // First item in new batch - prev is last item in existing ordered list
          prev = orderedPictures[orderedPictures.length - 1];
        } else if (index > 0) {
          // Not first item in new batch - prev is previous item in array
          prev = array[index - 1];
        }
        
        // Determine next
        let next: pgFullPicture | null = null;
        if (index < array.length - 1) {
          // Not last item in new batch - next is next item in array
          next = array[index + 1];
        }
        
        acc[pic.id] = { data: pic, prev, next };
        return acc;
      }, {} as PictureById);

      setPictureById(prev => {
        const updated = { ...prev, ...newDetails };
        
        // Update the last item in the existing orderedPictures to point to first new item
        if (orderedPictures.length > 0 && res.data.length > 0) {
          const lastExistingId = orderedPictures[orderedPictures.length - 1].id;
          const firstNewPicture = res.data[0];
          
          if (updated[lastExistingId]) {
            updated[lastExistingId] = {
              ...updated[lastExistingId],
              next: firstNewPicture
            };
          }
        }
        
        return updated;
      });
      
      setOrderedPictures(prev => [...prev, ...res.data]);
      })
      .catch(console.error);
  }, [data, orderedPictures, pictureById]);

  const pictureListItems = data?.pages.flatMap(page => page.data) ?? [];

  // Prefetch next page when approaching the end
  useEffect(() => {
    if (id && pictureById[id] && !pictureById[id]?.next && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [pictureById, id, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const resetList = useCallback(() => {
    setPictureById([]);
    queryClient.resetQueries({ queryKey: ['pictures'] });
  }, [queryClient]);

  usePictureMetadata({
    pictureById,
    originUrl: originUrlRef.current,
    initialMetadata,
  });

  const goToPrev = () => {
    if(pictureById[id].prev) router.push(`/picture/${pictureById[id].prev.id}`)
  };

  const goToNext = () => {
    if(pictureById[id].next) router.push(`/picture/${pictureById[id].next.id}`)
  };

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
        originUrl: originUrlRef.current,
        listStyle,
        setListStyle,
        goToPrev,
        goToNext,
        filter,
        setFilter,
      }}
    >
      {children}
    </PictureListContext.Provider>
  );
};
