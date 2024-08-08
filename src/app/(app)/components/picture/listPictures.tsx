"use client"

import PictureView from './picture'
import { Dispatch, SetStateAction, createContext, useEffect, useState } from 'react'
import fetchPictures from '@/app/actions/picture/fetchPictures'
import { LoadingAnimation } from '@/app/components/LoadingAnimation'
import UserProvider from '../../UserProvider'
import UnpublishedPictureView from './unpublishedPicture'
import { ObjectId } from 'mongoose'
import SubmissionPictureView from './submissionPicture'
import PictureSkeleton from './pictureSkeleton'

type PictureListItem = {
  id: number,
  is_published: boolean
}
export const PicturesContext = createContext<{
  pictures: PictureListItem[];
  setPictures: Dispatch<SetStateAction<PictureListItem[]>>;
  setPage: Dispatch<SetStateAction<number>>;
}>({pictures: [], setPictures: () => {}, setPage: () => {}})

export default function ListPictures({filter, isPublished = "published", submissionMode, inverted}: {filter: string, isPublished?: "published" | "unpublished" | "unpublishedWithoutRejected" | "all", submissionMode?: boolean, inverted?: boolean}) {
  const step = 3;
  const [pictures, setPictures] = useState<PictureListItem[]>([])
  const [page, setPage] = useState<number>(0)
  const [isEnded, setIsEnded] = useState<boolean>(false)

  useEffect(() => {
    const fetchNextPage = async () => {
      const picturesFetch: PictureListItem[] = JSON.parse(await fetchPictures(page, step, JSON.parse(filter), isPublished, inverted))
      if(picturesFetch.length === 0){
        setIsEnded(true)
      }else{
        setPictures(pictures => [...pictures, ...picturesFetch])
      }
    }
    if(!isEnded){ // fetch if current screenshot is not the last one
      fetchNextPage()
    }
  }, [page, isEnded, filter, isPublished])

  useEffect(() => {
    setInterval(() => {
      if ( // if just before the bottom of the page of scroll, continue fetching
        window.innerHeight + document.documentElement.scrollTop + 400 >= document.documentElement.offsetHeight
      ) {
        setPage(page => page + step)
      }
    }, 1000)
  }, [])
  return (
    <UserProvider>
      <PicturesContext.Provider value={{ pictures: pictures, setPictures: setPictures, setPage: setPage }}>
        {pictures.map((picture) => {
          if(submissionMode)
            return <SubmissionPictureView id={picture.id} key={picture.id.toString()} /> 
          else if(picture.is_published)
            return <PictureView id={picture.id} key={picture.id.toString()} />
          else
            return <UnpublishedPictureView id={picture.id} key={picture.id.toString()} /> 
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
        { !isEnded && (
          <div className="py-12">
            <LoadingAnimation />
          </div>
        ) }
      </PicturesContext.Provider>
    </UserProvider>
  )
}
