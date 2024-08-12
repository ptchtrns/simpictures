"use client"

import ImageDisplay from './imageDisplay';
import Image from 'next/image'
import Link from 'next/link'
import { useContext, useEffect, useState } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faLocationDot, faEarthAmericas, faDisplay, faPlane, faWalkieTalkie, faPuzzlePiece, faEllipsis, faLink, faHeart, faCopyright, faEye, faComment, faFlag, faCopy } from '@fortawesome/free-solid-svg-icons'
import { faHeart as regularFaHeart } from '@fortawesome/free-regular-svg-icons';

import ListComments from './comments/listComments';
import { RoundedButton, RoundedButtonDiv, RoundedButtonLink } from '@/app/components/styledComponents/RoundedButton';
import { StyledDropwdownMenu, StyledDropdownMenuLinkOption, StyledDropdownMenuButtonOption } from '@/app/components/styledComponents/Dropdown';
import { getFullPictureData } from '@/app/actions/picture/getFullPictureData';
import { LoadingAnimation } from '@/app/components/LoadingAnimation';
import PictureSkeleton from './pictureSkeleton';
import controlPictureLikes from '@/app/actions/picture/likes/controlPictureLikes';
import { UserContext } from '../../UserProvider';

import { decode } from "blurhash";
import { blurHashToDataURL } from '@/lib/pixelsToBase64';
import locationPrefixConverter from '@/lib/locationPrefixConverter';
import convertZuluToFullTime from '@/lib/convertMinutesToReadableTime';
import { pgFullPicture } from '@/app/types/data/pgPicture';
import { displayDate } from '@/lib/displayDate';
import { debounce } from '@/lib/debounce';
import { pfpWithPreview } from '@/lib/profileImages';
import Modal from '@/app/components/Modal';

/**
 * A normal component of picture
 * 
 * @param param0 
 * @returns 
 */

export default function PictureView ({ id }: { id: number }) {
  const user = useContext(UserContext)

  const [loading, setLoading] = useState<boolean>(true)
  const [data, setData] = useState<pgFullPicture | null>()
  const [likesNumber, setLikesNumber] = useState<number>(0)
  const [isLiked, setIsLiked] = useState<boolean>(false)
  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false)
  const [previewHash, setPreviewHash] = useState<string>("")
  const [attributionModal, setAttributionModal] = useState<boolean>(false)

  useEffect(() => {
    const fetch = async () => {
      const res = await getFullPictureData(id)
      const dataFetch: pgFullPicture = res ? JSON.parse(res) : null
      setLikesNumber(dataFetch.like_count ? dataFetch.like_count : 0)
      // Assuming dataFetch.picture?.preview_hash is of type string | undefined
      // and setPreviewHash is a function to set the preview hash
      const previewHash = dataFetch.preview_hash;
      const dataURL = previewHash ? blurHashToDataURL(previewHash) : undefined;

      if (dataURL !== undefined) {
        setPreviewHash(dataURL);
      } else {
        setPreviewHash("");
      }
      setData(dataFetch)
      setIsLiked(dataFetch.is_liked)
      setLoading(false)
    }
    try{
      fetch()
    }catch(e){
      console.log("Screenshot data fetching problem: "+e)
    }
    
  }, [id])
  

  return (
    <>
      <div className="block-element mb-4" id={id.toString()}>
        { !loading && data ? (
          <>
            <Modal isOpen={attributionModal} onClose={() => setAttributionModal(false)}>
              {
                data.usage_outside ?
                'User allows to use this screenshot outside of SimPictures.' :
                'User does not allow to use this screenshot outside of SimPictures.'
              }
            </Modal>
            <ImageDisplay image={data.image} alt={"Image description"} aspectRatio={data.aspect_ratio} previewHash={previewHash} />
            <div className="pb-2">
              <div className="px-6 pt-6">
                <div className="relative">
                  <div className="flex flex-col sm:flex-row">
                    <div>
                      <Link href={`/member/${data.user_username}`} className="flex flex-row group">
                        <div className="mr-4">
                          <div className="relative w-[50px] h-[50px] with-border-group rounded-full">
                            <Image {...(pfpWithPreview(data.user_pfp, data.user_pfp_preview_hash))} fill alt="profile picture" quality={100} className="rounded-full" />
                          </div>
                        </div>
                        <div>
                          <span className="font-bold text-xl block whitespace-nowrap">{data.user_username}</span>
                          <span className="text-color-secondary text-sm block whitespace-nowrap">{displayDate(new Date(data.created_at))}</span>
                        </div>
                      </Link>
                    </div>
                    <div className="flex flex-row w-full mt-4 mb-2 sm:my-0 justify-between sm:justify-end">
                      <div className="w-[50px] sm:ml-4 text-center text-sm text-color-secondary">
                        { user ? (
                          <RoundedButton icon={!isLiked ? regularFaHeart : faHeart} onClick={debounce(async () => {
                            const result = await controlPictureLikes(data.id)
                            if(result.result === "added"){
                              setIsLiked(true)
                              setLikesNumber(likesNumber => Number(likesNumber) + 1)
                            }else if(result.result === "removed"){
                              setIsLiked(false)
                              setLikesNumber(likesNumber => Number(likesNumber) - 1)
                            }
                          }, 1000, true)} className={isLiked ? "!text-red" : "hover:!text-red"} />
                        ) : (
                          <RoundedButtonLink icon={regularFaHeart} href="/auth/" className="with-border with-background with-text-color" />
                        )}

                        <span>{likesNumber}</span>
                      </div>
                      <div className="w-[50px] ml-4 text-center text-sm text-color-secondary">
                        <RoundedButton icon={faLink} onClick={() => {
                          navigator.clipboard.writeText(`${process.env.NEXT_PUBLIC_BASE_URL}/picture/${data.id.toString()}`)
                        }} />
                      </div>
                      <div className="w-[50px] ml-4 text-center">
                        <RoundedButton icon={faEllipsis} className="block" onClick={() => setDropDownMenu(dropDownMenu => !dropDownMenu)} />
                        <StyledDropwdownMenu showMenu={dropDownMenu} setShowMenu={setDropDownMenu}>
                          <StyledDropdownMenuButtonOption showMenu={dropDownMenu} setShowMenu={setDropDownMenu} icon={faCopy} text="Copy ID" onClick={() => {
                            navigator.clipboard.writeText(data.id.toString())
                          }} />
                        </StyledDropwdownMenu>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-lg">{data.description}</p>
                  <div className="flex flex-col lg:flex-row py-1">
                    <div className="flex flex-col flex-1 pr-8">
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon icon={faEarthAmericas} className="text-color-secondary mt-1" />
                        </div>
                        <div className="flex flex-col">
                          {locationPrefixConverter(data.location_prefix)} {data.location_airport_icao ? data.location_airport_name + " (" + data.location_airport_icao + ")" : data.location_string}
                        </div>
                      </div>
                      { data.departure_airport_icao && data.departure_airport_name && (
                        <div className="flex flex-row py-1">
                          <div className="flex flex-col w-4 mr-4 items-center">
                            <FontAwesomeIcon icon={faLocationDot} className="text-color-secondary mt-1" />
                            <Image alt="Route line" src={"/line.svg"} height={50} width={2} className="my-2 select-none" />
                            <FontAwesomeIcon icon={faLocationDot} className="text-color-secondary mb-1" />
                          </div>
                          <div className="flex flex-col">
                            <div>{data.departure_airport_icao} - {data.departure_airport_name}</div>
                            <div className="flex grow items-center">
                              <div className="flex flex-col">
                                <span className="block text-sm text-color-secondary">{data.flight_number}</span>
                                <span className="block text-sm text-color-secondary">{data.flight_time && convertZuluToFullTime(data.flight_time.toString()) + " / "}{data.flight_distance}nm</span>
                              </div>
                            </div>
                            <div>{data.arrival_airport_icao} - {data.arrival_airport_name}</div>
                          </div>
                        </div>
                      ) }
                    </div>
                    <div className="flex flex-col flex-1">
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon icon={faPlane} className="text-color-secondary mt-1" />
                        </div>
                        <div className="flex flex-col">
                          <span className="block">{data.aircraft_name}</span>
                          { data.airline_name && (
                            <span className="block">{data.airline_name}{data.aircraft_registration && `, ${data.aircraft_registration}`}</span>
                          ) }
                        </div>
                      </div>
                      {data.callsign && (
                        <div className="flex flex-row py-1">
                          <div className="flex flex-col w-4 mr-4 items-center">
                            <FontAwesomeIcon icon={faWalkieTalkie} className="text-color-secondary mt-1" />
                          </div>
                          <div className="flex flex-col">
                            {data.callsign}
                          </div>
                        </div>
                      )}
                      <div className="flex flex-row py-1">
                        <div className="flex flex-col w-4 mr-4 items-center">
                          <FontAwesomeIcon icon={faDisplay} className="text-color-secondary mt-1" />
                        </div>
                        <div className="flex flex-col">
                          {data.flightsim_name}
                        </div>
                      </div>
                    </div>
                  </div>
                  {data.addons && data.addons.length > 0 && (
                    <div className="flex flex-row py-1">
                      <div className="flex flex-col w-4 mr-4 items-center">
                        <FontAwesomeIcon icon={faPuzzlePiece} className="text-color-secondary mt-1" />
                      </div>
                      <div>
                        {data.addons.map((addon: {id: number, name: string}) => (
                          <button className="inline-block px-3 btn-blue rounded-full !font-normal mr-1 mb-1" key={id+"-"+addon.id.toString()}>{addon.name}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-row py-1">
                    <div className="flex flex-col w-4 mr-4 items-center">
                      <FontAwesomeIcon icon={faCopyright} className="text-color-secondary mt-1" />
                    </div>
                    <div className="flex flex-col">
                      <span onClick={(e) => {
                        setAttributionModal(true)
                      }} className="hover:underline cursor-pointer text-color-secondary">
                        {
                          data.usage_outside ?
                          'User allows to use this screenshot outside of SimPictures.' :
                          'User does not allow to use this screenshot outside of SimPictures.'
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <ListComments pictureId={data.id} commentsNumber={data.comment_count} />
            </div>
          </>
        ) : (
          <>
            <PictureSkeleton />
          </>
        )}
      </div>
    </>
  )
}