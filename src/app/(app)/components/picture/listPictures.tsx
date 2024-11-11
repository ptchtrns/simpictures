"use client"

import PictureView from './picture'
import { Dispatch, SetStateAction, createContext, useEffect, useState } from 'react'
import { LoadingAnimationCircle } from '@/app/components/LoadingAnimation'
import UserProvider from '../../UserProvider'
import UnpublishedPictureView from './unpublishedPicture'
import { ObjectId } from 'mongoose'
import SubmissionPictureView from './submissionPicture'
import PictureSkeleton from './pictureSkeleton'
import { blurHashToDataURL } from '@/lib/pixelsToBase64'
import axios from 'axios'

type PictureListItem = {
  id: number,
  is_published: boolean,
  user_id?: number,
  image: string,
  aspect_ratio: string,
  preview_hash: string
}
export const PicturesContext = createContext<{
  pictures: PictureListItem[];
  setPictures: Dispatch<SetStateAction<PictureListItem[]>>;
  setPage: Dispatch<SetStateAction<number>>;
}>({pictures: [], setPictures: () => {}, setPage: () => {}})

export default function ListPictures({filter, isPublished = "published", submissionMode, inverted, multiplePictures = true}: {filter: string, isPublished?: "published" | "unpublished" | "unpublishedWithoutRejected" | "all", submissionMode?: boolean, inverted?: boolean, multiplePictures?: boolean}) {
  const step = 3;
  const [pictures, setPictures] = useState<PictureListItem[]>([])
  const [page, setPage] = useState<number>(0)
  const [isEnded, setIsEnded] = useState<boolean>(false)
  const [fetchInProgress, setFetchInProgress] = useState<boolean>(true)

  const fetchNextPage = async () => {
    setFetchInProgress(true)
/*     const picturesFetch: PictureListItem[] = JSON.parse(await fetchPictures(page, step, JSON.parse(filter), isPublished, inverted)) */
  const picturesFetch: PictureListItem[] = (
    await axios.get('/api/v1/fetchPictures', {
      params: {
        skip: page,
        limit: step,
        isPublished,
        inverted,
        ...JSON.parse(filter)
      }
    })
  ).data;

    if(picturesFetch.length === 0){
      setIsEnded(true)
    }else{
      setPictures(pictures => [...pictures, ...picturesFetch])
    }
    setFetchInProgress(false)
  }

  useEffect(() => {
    if(!isEnded) fetchNextPage() // fetch if current screenshot is not the last one
  }, [page, isEnded, filter, isPublished])

  function scrollDebounce(fn: Function, delay: number) {
    let timeoutId: NodeJS.Timeout;
    return (...args: any[]) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      timeoutId = setTimeout(() => {
        fn(...args);
      }, delay);
    };
  }

  useEffect(() => {
    const handleScroll = scrollDebounce(() => {
      if (
        window.innerHeight + document.documentElement.scrollTop + 3000 >= document.documentElement.offsetHeight && // bigger number = earlier fetch
        !fetchInProgress
      ) {
        alert("hello sigma")
        setPage(page => page + step);
      }
    }, 300); // 300ms debounce time
  
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [fetchInProgress]);
  
  return (
    <div style={{overflowAnchor: "none"}}>
      <UserProvider>
        <PicturesContext.Provider value={{ pictures: pictures, setPictures: setPictures, setPage: setPage }}>
          {pictures.map((picture) => {
            const previewHash = picture.preview_hash;
            const dataURL = blurHashToDataURL(previewHash) || "";
            if(submissionMode)
              return <SubmissionPictureView id={picture.id} key={picture.id.toString()} /> 
            else if(picture.is_published)
              return <PictureView id={picture.id} key={picture.id.toString()} image={picture.image} aspectRatio={picture.aspect_ratio} previewHash={dataURL} />
            else
              return <UnpublishedPictureView id={picture.id} key={picture.id.toString()} image={picture.image} aspectRatio={picture.aspect_ratio} previewHash={dataURL} /> 
          })}
  {/*         {page === 0 && (
            <>
              <div className="block-element mb-4">
                <PictureSkeleton />
              </div>
              <div className="block-element mb-4">
                <PictureSkeleton />
              </div>
            </>
          )} */}
          { pictures.length !== 1 && !multiplePictures && (
            <div className="block-element with-border mb-4">
              <PictureSkeleton />
            </div>
          )}
          { !isEnded && multiplePictures && (
            <div className="">
              <div className="block-element with-border mb-4">
                <PictureSkeleton />
              </div>
              <div className="block-element with-border mb-4">
                <PictureSkeleton />
              </div>
            </div>
          ) }
        </PicturesContext.Provider>
      </UserProvider>
    </div>
  )
}
