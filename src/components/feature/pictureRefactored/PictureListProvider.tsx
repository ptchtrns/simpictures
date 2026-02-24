"use client";

import { pgFullPicture } from "@/app/types/data/pgPicture";
import axios from "axios";
import { useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { createContext, Dispatch, ReactNode, SetStateAction, useContext, useEffect, useRef, useState } from "react";
import { PicturesFilter } from "@/app/api/v1/pictures/route";

export type PictureListItem = {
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
  listStyle: "list" | "masonry";
  setListStyle: Dispatch<SetStateAction<"list" | "masonry">>;
  filter: PicturesFilter;
  setFilter: Dispatch<SetStateAction<PicturesFilter>>;
  originUrl: string;
  setOriginUrl: Dispatch<SetStateAction<string>>;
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

export const PictureListProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const [pictureById, setPictureById] = useState<PictureById>({});
  const [orderedPictures, setOrderedPictures] = useState<pgFullPicture[]>([]);
  const [originUrl, setOriginUrl] = useState<string>("");
  const [filter, setFilter] = useState<PicturesFilter>({});
  const firstRender = useRef(true);

  const [listStyle, setListStyle] = useState<"list" | "masonry">(() => {
    if (typeof window === "undefined") return "masonry";
    const stored = window.localStorage.getItem("pictureListStyle");
    return stored === "list" || stored === "masonry" ? stored : "masonry";
  });

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    localStorage.setItem("pictureListStyle", listStyle);
  }, [listStyle]);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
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
        const newDetails = Object.fromEntries(
          res.data.map((pic, index, array) => {
            const prev = index === 0 && orderedPictures.length > 0
              ? orderedPictures[orderedPictures.length - 1]
              : index > 0
              ? array[index - 1]
              : null;
            
            const next = index < array.length - 1 ? array[index + 1] : null;
            
            return [pic.id, { data: pic, prev, next }];
          })
        );

        setPictureById(prev => {
          const updated: PictureById = { ...prev, ...newDetails };
          
          // Update the last item in the existing orderedPictures to point to first new item
          if (orderedPictures.length > 0 && res.data.length > 0) {
            const lastExistingId = orderedPictures[orderedPictures.length - 1].id;
            updated[lastExistingId] = {
              ...updated[lastExistingId],
              next: res.data[0]
            };
          }
          
          return updated;
        });
        
        setOrderedPictures(prev => [...prev, ...res.data]);
      })
      .catch(console.error);
  }, [data, orderedPictures, pictureById]);

  const pictureListItems = data?.pages.flatMap(page => page.data) ?? [];

  const resetList = () => {
    setPictureById({});
    queryClient.resetQueries({ queryKey: ['pictures'] });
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