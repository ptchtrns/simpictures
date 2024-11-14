"use client";

import PictureView from "./Picture";
import {
  Dispatch,
  SetStateAction,
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import UserProvider from "../../UserProvider";
import UnpublishedPictureView from "./UnpublishedPicture";
import SubmissionPictureView from "./SubmissionPicture";
import PictureSkeleton from "./PictureSkeleton";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import axios from "axios";
import throttle from "@/lib/throttle";

type PictureListItem = {
  id: number;
  is_published: boolean;
  user_id?: number;
  image: string;
  aspect_ratio: string;
  preview_hash: string;
};
export const PicturesContext = createContext<{
  pictures: PictureListItem[];
  setPictures: Dispatch<SetStateAction<PictureListItem[]>>;
  setPage: Dispatch<SetStateAction<number>>;
}>({ pictures: [], setPictures: () => {}, setPage: () => {} });

export default function ListPictures({
  filter,
  isPublished = "published",
  submissionMode,
  inverted,
  multiplePictures = true,
}: {
  filter: string;
  isPublished?:
    | "published"
    | "unpublished"
    | "unpublishedWithoutRejected"
    | "all";
  submissionMode?: boolean;
  inverted?: boolean;
  multiplePictures?: boolean;
}) {
  const step = 3;
  const [pictures, setPictures] = useState<PictureListItem[]>([]);
  const [page, setPage] = useState<number>(0);
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const fetchInProgressRef = useRef<boolean>(false);

  const fetchNextPage = useCallback(async () => {
    if (fetchInProgressRef.current) return;

    fetchInProgressRef.current = true;

    try {
      const picturesFetch: PictureListItem[] = (
        await axios.get("/api/v1/fetchPictures", {
          params: {
            skip: page,
            limit: step,
            isPublished,
            inverted,
            ...JSON.parse(filter),
          },
        })
      ).data;

      if (picturesFetch.length === 0) {
        setIsEnded(true);
      } else {
        setPictures((prevPictures) => [...prevPictures, ...picturesFetch]);
      }
    } finally {
      fetchInProgressRef.current = false;
    }
  }, [page, filter, isPublished, inverted]);

  useEffect(() => {
    if (!isEnded && !fetchInProgressRef.current) {
      fetchNextPage();
    }
  }, [page, isEnded, filter, isPublished, fetchNextPage]);

  const handleScroll = throttle(() => {
    if (
      window.innerHeight + document.documentElement.scrollTop + 3000 >=
        document.documentElement.offsetHeight &&
      !fetchInProgressRef.current &&
      !isEnded
    ) {
      setPage((prevPage) => prevPage + step);
    }
  }, 300);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  return (
    <div style={{ overflowAnchor: "none" }}>
      <UserProvider>
        <PicturesContext.Provider
          value={{
            pictures: pictures,
            setPictures: setPictures,
            setPage: setPage,
          }}
        >
          {pictures.map((picture, index) => {
            const previewHash = picture.preview_hash;
            const dataURL = blurHashToDataURL(previewHash) || "";
            if (submissionMode)
              return (
                <SubmissionPictureView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                />
              );
            else if (picture.is_published)
              return (
                <PictureView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                  image={picture.image}
                  aspectRatio={picture.aspect_ratio}
                  previewHash={dataURL}
                />
              );
            else
              return (
                <UnpublishedPictureView
                  id={picture.id}
                  key={picture.id.toString() + "-" + index}
                  image={picture.image}
                  aspectRatio={picture.aspect_ratio}
                  previewHash={dataURL}
                />
              );
          })}
          {pictures.length !== 1 && !multiplePictures && (
            <div className="block-element with-border mb-4">
              <PictureSkeleton />
            </div>
          )}
          {!isEnded && multiplePictures && (
            <div className="">
              <div className="block-element with-border mb-4">
                <PictureSkeleton />
              </div>
              <div className="block-element with-border mb-4">
                <PictureSkeleton />
              </div>
            </div>
          )}
        </PicturesContext.Provider>
      </UserProvider>
    </div>
  );
}
