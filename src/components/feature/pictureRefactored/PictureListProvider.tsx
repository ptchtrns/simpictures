"use client";

import { pgFullPicture } from "@/app/types/data/pgPicture";
import axios from "axios";
import { useQueryClient, useInfiniteQuery, InfiniteData } from "@tanstack/react-query";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { usePictureMetadata } from "./usePictureMetadata";
import { MetadataObject } from "@/lib/utils/setMetadata";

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

type PictureListContextType = {
  pictureListItems: PictureListItem[];
  pictureDetails: Record<number, pgFullPicture>;
  getPictureById: (id: number) => pgFullPicture | undefined;
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  resetList: () => void;
  originUrl: string;
};

type PictureListResponse = {
  data: PictureListItem[];
  nextCursor: string | null;
};

export const PictureListContext = createContext<PictureListContextType | null>(null);

export const usePictureList = () => {
  const ctx = useContext(PictureListContext);
  if (!ctx) throw new Error("usePictureList must be used inside PictureListProvider");
  return ctx;
};

const fetchPictureList = async ({ pageParam }: { pageParam?: string }) => {
  const res = await axios.get<PictureListResponse>("/api/v1/pictures", {
    params: { cursor: pageParam, sort_by: "created_at" },
  });
  return res.data;
};

export const PictureListProvider = ({ children, initialMetadata }: { children: ReactNode, initialMetadata: MetadataObject }) => {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const originUrlRef = useRef<string | null>(null);
  if(!originUrlRef.current) {
    originUrlRef.current = pathname;
  }
  const [pictureDetails, setPictureDetails] = useState<Record<number, pgFullPicture>>({});
  const getPictureById = useCallback(
    (id: number) => pictureDetails[id],
    [pictureDetails]
  );

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['pictures'],
    queryFn: fetchPictureList,
    initialPageParam: undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  useEffect(() => {
    if (!data) return;

    // Flatten all pages into one array
    const allItems = data.pages.flatMap(page => page.data);

    // Extract IDs we haven’t fetched full data for
    const idsToFetch = allItems
      .map(item => item.id)
      .filter(id => !pictureDetails[id]);

    if (idsToFetch.length === 0) return;

    // Fetch full data
    axios.get<pgFullPicture[]>('/api/v1/picture',
      {
        params: { id: idsToFetch },
        paramsSerializer: { indexes: null }
      }
    )
      .then(res => {
        const newDetails = res.data.reduce((acc, pic) => {
          acc[pic.id] = pic;
          return acc;
        }, {} as Record<number, pgFullPicture>);

        setPictureDetails(prev => ({ ...prev, ...newDetails }));
      })
      .catch(console.error);
  }, [data]);

  const pictureListItems = data?.pages.flatMap(page => page.data) ?? [];

  const resetList = useCallback(() => {
    setPictureDetails([]);
    queryClient.resetQueries({ queryKey: ['pictures'] });
  }, [queryClient]);

  usePictureMetadata({
    getPictureById,
    originUrl: originUrlRef.current,
    initialMetadata,
  });

  return (
    <PictureListContext.Provider
      value={{
        pictureListItems,
        pictureDetails,
        getPictureById,
        fetchNextPage,
        hasNextPage: !!hasNextPage,
        isFetchingNextPage,
        resetList,
        originUrl: originUrlRef.current,
      }}
    >
      {children}
    </PictureListContext.Provider>
  );
};
