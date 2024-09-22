"use client"

import Link from 'next/link'
import Image from 'next/image'
import { Suspense, useEffect, useState } from 'react'
import { AuthCheck, checkAuth } from '@/app/actions/auth/checkAuth'
import { signOut } from '@/app/actions/auth/signOut'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faMagnifyingGlass, faRightFromBracket, faUser, faGear, faPlus, faHammer, faArrowRightToBracket, faClose } from '@fortawesome/free-solid-svg-icons'
import { RoundedButton, RoundedButtonLink } from '@/app/components/styledComponents/RoundedButton'
import { StyledDropwdownMenu, StyledDropdownMenuLinkOption, StyledDropdownMenuFormButtonOption } from '@/app/components/styledComponents/Dropdown'

import SearchBar from './searchBar'
import { pfpWithPreview } from '@/lib/profileImages'
import { StyledButtonLink } from '@/app/components/styledComponents/StyledButton'
import { useSearchParams } from 'next/navigation'


/**
 * 
 * Header
 * 
 */

export default function AppHeader() {
  const searchParams = useSearchParams();
    const [user, setUser] = useState<AuthCheck | null | undefined>(undefined);
    const [showUserMenu, setShowUserMenu] = useState(false)
    const [onTop, setOnTop] = useState<boolean>(true)
    const [searchInputOpen, setSearchInputOpen] = useState<boolean>(false)
    const [inputValue, setInputValue] = useState<string>(searchParams.get("q") as string || "")

    const [headerTop, setHeaderTop] = useState(0)

    useEffect(() => {

      let prevScrollPos = window.scrollY || document.documentElement.scrollTop;

      const handleScroll = () => {
        const currentScrollPos = window.scrollY || document.documentElement.scrollTop;
        const change = (currentScrollPos - prevScrollPos) * 0.85;
        prevScrollPos = currentScrollPos;
    
        setHeaderTop((headerTop) => {
          if(window.scrollY <= 0){ // safari scroll fix
            return 0;
          } else if (headerTop - change >= 0) {
            return 0;
          } else if (headerTop - change <= -66) {
            return -66;
          } else {
            return headerTop - change;
          }
        });
        setOnTop(() => {
          if(window.scrollY != 0)
            return false
          else
            return true
        })
      };
    
      // Add scroll event listener to the window
      window.addEventListener('scroll', handleScroll);
    
      // Cleanup function to remove the event listener when component unmounts
      return () => {
        window.removeEventListener('scroll', handleScroll);
      };

    });

    useEffect(() => {
      const fetchUser = async () => {
        try {
          const user: AuthCheck | null = await checkAuth();
          setUser(user);
        } catch (error) {
          console.error('Error fetching user:', error);
        }
      };
  
      fetchUser();
    }, []);

    async function signOutWrapper() {
        signOut()
    }

    return (
      <> {/* prevous classes, if you did some changes but want to revert back: w-full py-3 fixed backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] x-10 z-[20] px-3 sm:px-12 md:px-24 xl:px-32 2xl:px-0 */}
      {/* child block: flex items-center 2xl:w-[1300px] 2xl:mx-auto */}
        <header className={`w-full py-3 fixed backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] x-10 z-[20] px-3 sm:px-12 md:px-24 xl:px-32 2xl:px-0`} style={{top: headerTop+"px"}}>
          <div className={`${searchInputOpen ? "block" : "hidden"} w-full flex gap-4`}>
            <div className="grow">
              <Suspense>
                <SearchBar onTop={onTop} inputValue={inputValue} setInputValue={setInputValue} />
              </Suspense>
            </div>
            <RoundedButton icon={faClose} onClick={() => setSearchInputOpen(false)} contrast />
          </div>
          <div className={`${searchInputOpen && "hidden"} flex items-center 2xl:w-[1300px] 2xl:mx-auto`}>
            <Link href="/" className="flex items-center h-10 w-10 relative drop-shadow-xl">
              <Image src="/logo-square-black.svg" alt="simpictures logo" fill />
            </Link>
            <div className={`hidden sm:block absolute sm:relative sm:mx-auto sm:w-1/2`}>
              <Suspense>
                <SearchBar onTop={onTop} inputValue={inputValue} setInputValue={setInputValue} />
              </Suspense>
            </div>
            <div className="ml-auto sm:ml-0 flex items-center relative">
                <RoundedButton icon={faMagnifyingGlass} className="block sm:hidden mr-3" onClick={() => setSearchInputOpen(true)} contrast />
                { user ? (
                  <>
                    <RoundedButtonLink href="/upload" icon={faPlus} contrast />
                    <button onClick={() => setShowUserMenu(!showUserMenu)} id="userMenuButton" className="ml-3 rounded-full">
                      <div className="w-10 h-10 relative inline-block align-top rounded-full">
                        <Image {...(pfpWithPreview(user.pfp, user.pfp_preview_hash))} fill alt="profile picture" className="rounded-full" />
                      </div>
                    </button>
                    <StyledDropwdownMenu showMenu={showUserMenu} setShowMenu={setShowUserMenu}>
                      <StyledDropdownMenuLinkOption showMenu={showUserMenu} setShowMenu={setShowUserMenu} href="/member" icon={faUser} text={user.username} />
                      <StyledDropdownMenuLinkOption showMenu={showUserMenu} setShowMenu={setShowUserMenu} href="/settings" icon={faGear} text={"Settings"} />
                      { user.status === "moderator" && <StyledDropdownMenuLinkOption showMenu={showUserMenu} setShowMenu={setShowUserMenu} href="/moderation" icon={faHammer} text={"Moderation"} /> }
                      <StyledDropdownMenuFormButtonOption showMenu={showUserMenu} setShowMenu={setShowUserMenu} action={signOutWrapper} icon={faRightFromBracket} text={"Sign out"} />
                    </StyledDropwdownMenu>
                  </>
                ) : user === null ? (
                    <div className="flex items-center">
                      <StyledButtonLink icon={faArrowRightToBracket} href="/auth" btnClassName="btn btn-blue w-full" className="text-white" text="Sign Up" />
                    </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-full animate-pulse bg-bw4 dark:bg-bw1"></div>
                  </>
                ) }
            </div>
          </div>
        </header>
        {user && user.status === "unverified" ? (
          <div className="fixed w-full bg-yellow-100/75 dark:bg-yellow-300/75 z-[5]" style={{top: (headerTop+66)+"px"}}>
            <div className="2xl:w-[1450px] mx-3 sm:mx-6 xl:mx-12 2xl:mx-auto py-3">
              <span>
                Please confirm your e-mail. If you&apos;ve already done this, please click <button type="button" onClick={() => {window.location.reload()}} className="underline">here</button> to check. Please note that some functions may not work when e-mail is not confirmed.
              </span>
            </div>
          </div>
        ) : ''}
      </>
    )
}