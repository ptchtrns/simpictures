"use client"

/**
 * This is the page for member data on member page
 */

import { headers } from 'next/headers'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from "react"

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPlus, faEllipsis, faLink, faPen, faFlag, faEyeDropper, faFloppyDisk, faRotateLeft, faCopy } from '@fortawesome/free-solid-svg-icons'
import { RoundedButton, RoundedButtonLink } from '@/app/components/styledComponents/RoundedButton';
import { StyledDropwdownMenu, StyledDropdownMenuLinkOption, StyledDropdownMenuButtonOption } from "@/app/components/styledComponents/Dropdown";
import { pgUser } from '@/app/types/data/pgUser'
import { banner, getBannerUrlByUuid, isBannerColor, pfpWithPreview } from '@/lib/profileImages'
import { displayDate } from '@/lib/displayDate'
import { blurHashToDataURL } from '@/lib/pixelsToBase64'
import { Interweave } from 'interweave'
import { polyfill } from 'interweave-ssr';
import ReadMore from '@/app/components/ReadMore'

polyfill();

export default function MemberData({user, sameUserMode}: { user: string, sameUserMode: boolean }) {

  const userObject: pgUser = JSON.parse(user)

  const copyToClipboard = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    navigator.clipboard.writeText(window.location.toString())
  }

  const [dropDownMenu, setDropDownMenu] = useState(false)

  return (
      <div className="block-element with-border mb-6">
        <div className="relative z-[0]">
          <div className={`w-full aspect-[2.5/1] bg-cover bg-center relative rounded-[14px] overflow-hidden`} style={isBannerColor(userObject.banner) ? {backgroundColor: userObject.banner} : undefined}>
            <div className={`absolute inset-0 bg-gradient-to-t z-[2] ${isBannerColor(userObject.banner) ? "from-black/20" : "from-black/30"} via-transparent`}></div>
            { !isBannerColor(userObject.banner) && <Image fill src={getBannerUrlByUuid(userObject.banner)} alt="User's banner" {...(userObject.banner_preview_hash && { placeholder: "blur", blurDataURL: blurHashToDataURL(userObject.banner_preview_hash) })} /> }
          </div>
          <div className="absolute top-[calc((100vw/2.5)-72.5px)] sm:top-[calc((100vw/2.5)-122.5px)] md:top-[calc((100vw/2.5)-152.5px)] lg:top-[calc((100vw/2.5)-235px)] xl:top-[calc((100vw/2.5)-260px)] 2xl:top-[375px] flex items-center text-white w-full px-8 z-[5]">
            <div className="w-[125px] h-[125px] lg:w-[200px] lg:h-[200px] relative inline-block align-top mx-auto lg:ml-0 lg:mr-6">
              <Image {...(pfpWithPreview(userObject.pfp, userObject.pfp_preview_hash))} fill alt="profile picture" quality={100} className="border-8 border-white dark:border-bw1 rounded-full" />
            </div>
            <div className="mr-auto lg:inline-block hidden">
              <h1 className="text-3xl font-bold mb-1">{userObject.username}</h1>
              <span className="block">{userObject.quick_bio}</span>
            </div>
{/*             <div className="hidden xl:inline-block">
              <div className="inline-block text-center w-24">
                <span className="block text-2xl font-extrabold">4</span>
                <span className="block">Followers</span>
              </div>
              <div className="inline-block text-center w-24">
                <span className="block text-2xl font-extrabold">4</span>
                <span className="block">Following</span>
              </div>
              <div className="inline-block text-center w-24">
                <span className="block text-2xl font-extrabold">4</span>
                <span className="block">Posts</span>
              </div>
            </div> */}
          </div>
          <div className="px-3 sm:px-6 py-2 relative z-[5] text-right w-full">
            { !sameUserMode && (
              <div className="hidden xl:inline-block relative w-auto text-left align-top">
{/*                 <FontAwesomeIcon
                  icon={faPlus}
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  color="white"
                />
                <Link href="/auth/sign-up/" className="btn btn-blue w-full">
                  Follow
                </Link> */}
              </div>
            ) }
            { sameUserMode && (
              <RoundedButtonLink icon={faPen} href="/settings" className="hidden md:inline-block" />
            ) }
            <RoundedButton icon={faLink} onClick={copyToClipboard} className="ml-3" />
{/*             <div className="inline-block relative w-auto text-left align-top">
              <RoundedButton icon={faEllipsis} onClick={() => setDropDownMenu(!dropDownMenu)} className="ml-3" />
              <StyledDropwdownMenu showMenu={dropDownMenu} setShowMenu={setDropDownMenu}>
                { sameUserMode && (
                  <StyledDropdownMenuLinkOption showMenu={dropDownMenu} setShowMenu={setDropDownMenu} href="/settings/profile" icon={faPen} text="Edit profile" className="md:hidden" />
                )}
              </StyledDropwdownMenu>
            </div> */}
          </div>
          {/* Mobile version divs */}
          <div className="md:mt-0 px-6 sm:px-12 pb-4 xl:pr-[15%]">
            <div className="inline-block align-top w-full">
              <div className="block lg:hidden pb-3 text-center">
                <h1 className="text-3xl font-bold mb-1">{userObject.username}</h1>
                <span className="block">{userObject.quick_bio}</span>
              </div>
{/*               <div className="xl:hidden flex justify-center pb-6">
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Followers</span>
                </div>
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Following</span>
                </div>
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Posts</span>
                </div>
              </div> */}
              { sameUserMode ? (
                ''
              ) : (
                <div className="text-center">
{/*                   <div className="inline-block xl:hidden relative w-auto text-left align-top mb-6">
                    <FontAwesomeIcon
                      icon={faPlus}
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      color="white"
                    />
                    <Link href="/auth/sign-up/" className="btn btn-blue w-full">
                      Follow
                    </Link>
                  </div> */}
                </div>
              ) }
              {/* Mobile version divs END */}
              { userObject.bio && (
                <div className="pb-4">
                  <span className="text-color-secondary text-sm">
                    Bio
                  </span>
                  <div style={{ whiteSpace: 'pre-wrap' }}><ReadMore maxLines={4}><Interweave content={userObject.bio as string} className="text-md mt-1" noHtml /></ReadMore></div>
                </div>
              ) }
              <div className="pb-2 pr-6 inline-block">
                <span className="text-color-secondary text-sm">Member since</span><br />
                <span>
                  {displayDate(new Date(userObject.created_at))}
                </span>
              </div>
              { userObject.home_airport_icao ? (
                <div className="pb-2 pr-6 inline-block">
                  <span className="text-color-secondary text-sm">Based in</span><br />
                  <span>
                    {userObject.home_airport_icao}
                  </span>
                </div>
              ) : '' }
            </div>
          </div>
        </div>
      </div>
  )
}