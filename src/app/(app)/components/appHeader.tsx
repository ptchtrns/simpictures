"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense, useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions/auth/signOut";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faRightFromBracket,
  faUser,
  faGear,
  faPlus,
  faHammer,
  faArrowRightToBracket,
  faClose,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import {
  RoundedButton,
  RoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuLinkOption,
  StyledDropdownMenuFormButtonOption,
} from "@/app/components/styledComponents/Dropdown";

import SearchBar from "./SearchBar";
import { pfpWithPreview } from "@/lib/profileImages";
import { StyledButtonLink } from "@/app/components/styledComponents/StyledButton";
import { useSearchParams } from "next/navigation";
import useClickOutside from "@/lib/useClickOutside";
import CheckAuth from "@/lib/types/CheckAuth";
import checkAuth from "@/app/actions/auth/checkAuth";

/**
 *
 * Header
 *
 */

export default function AppHeader() {
  const searchParams = useSearchParams();
  const [user, setUser] = useState<CheckAuth | null | undefined>(undefined);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setShowUserMenu(false), [menuButtonRef, menuRef]);
  const [onTop, setOnTop] = useState<boolean>(true);
  const [searchInputOpen, setSearchInputOpen] = useState<boolean>(false);
  const [inputValue, setInputValue] = useState<string>(
    (searchParams.get("q") as string) || "",
  );

  const [headerTop, setHeaderTop] = useState(0);

  const [menu, setMenu] = useState<boolean>(false);

  useEffect(() => {
    let prevScrollPos = window.scrollY || document.documentElement.scrollTop;

    const handleScroll = () => {
      const currentScrollPos =
        window.scrollY || document.documentElement.scrollTop;
      const change = (currentScrollPos - prevScrollPos) * 0.85;
      prevScrollPos = currentScrollPos;

      setHeaderTop((headerTop) => {
        if (window.scrollY <= 0) {
          // safari scroll fix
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
        if (window.scrollY != 0) return false;
        else return true;
      });
    };

    // Add scroll event listener to the window
    window.addEventListener("scroll", handleScroll);

    // Cleanup function to remove the event listener when component unmounts
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user: CheckAuth | null = await checkAuth();
        setUser(user);
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };

    fetchUser();
  }, []);

  async function signOutWrapper() {
    signOut();
  }

  return (
    <>
      <header
        className={`w-full py-3 fixed backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] x-10 z-[20] px-1.5 sm:px-12 xl:px-48 2xl:px-56`}
        style={{ top: headerTop + "px" }}
      >
        <div
          className={`${searchInputOpen ? "block" : "hidden"} w-full flex gap-4`}
        >
          <div className="grow">
            <Suspense>
              <SearchBar
                onTop={onTop}
                inputValue={inputValue}
                setInputValue={setInputValue}
              />
            </Suspense>
          </div>
          <RoundedButton
            icon={faClose}
            onClick={() => setSearchInputOpen(false)}
            contrast
          />
        </div>
        <div
          className={`${searchInputOpen && "hidden"} flex items-center 2xl:max-w-[1300px] 2xl:mx-auto`}
        >
          <div className="flex flex-row items-end">
            <Link
              href="/"
              className="flex items-center h-10 w-10 relative drop-shadow-xl object-cover"
            >
              <Image
                src="/logo-square-black.svg"
                alt="simpictures logo"
                className="min-w-10 object-cover"
                fill
              />
            </Link>
            <span className="text-color-secondary text-[8px] ml-1 whitespace-nowrap">
              {process.env.NEXT_PUBLIC_APP_VERSION ?? ""}
            </span>
          </div>
          <button
            className="text-md block md:hidden ml-3 text-color-secondary"
            onClick={() => setMenu(!menu)}
          >
            <FontAwesomeIcon icon={faChevronDown} />
          </button>
          <div className={`hidden md:block absolute sm:relative ml-10`}>
            <div className="max-w-[250px]">
              <Suspense>
                <SearchBar
                  onTop={onTop}
                  inputValue={inputValue}
                  setInputValue={setInputValue}
                />
              </Suspense>
            </div>
          </div>
          <div className="relative hidden md:flex text-color-secondary mr-auto">
            <Link
              href="https://simpictures.com/blog/"
              className="text-md ml-8 hover:text-bw1 dark:hover:text-white"
            >
              Blog
            </Link>
            <Link
              href="https://simpictures.com/docs/"
              className="text-md ml-8 mr-8 hover:text-bw1 dark:hover:text-white"
            >
              About
            </Link>
          </div>
          <div className="ml-auto md:ml-0 flex items-center relative">
            <RoundedButton
              icon={faMagnifyingGlass}
              className="block md:hidden"
              onClick={() => setSearchInputOpen(true)}
              contrast
            />
            {user ? (
              <>
                <RoundedButtonLink
                  href="/upload"
                  icon={faPlus}
                  contrast
                  className="ml-3"
                />
                <button
                  onClick={() => setShowUserMenu((prev) => !prev)}
                  id="userMenuButton"
                  className="ml-3 rounded-full"
                  ref={menuButtonRef}
                >
                  <div className="w-10 h-10 relative inline-block align-top rounded-full">
                    <Image
                      {...pfpWithPreview(user.pfp, user.pfp_preview_hash)}
                      fill
                      alt="profile picture"
                      className="rounded-full"
                    />
                  </div>
                </button>
                <StyledDropwdownMenu
                  showMenu={showUserMenu}
                  setShowMenu={setShowUserMenu}
                  ref={menuRef}
                >
                  <StyledDropdownMenuLinkOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    href={"/member/" + user.username}
                    icon={faUser}
                    text={user.username}
                  />
                  <StyledDropdownMenuLinkOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    href="/settings"
                    icon={faGear}
                    text={"Settings"}
                  />
                  {user.status === "moderator" && (
                    <StyledDropdownMenuLinkOption
                      showMenu={showUserMenu}
                      setShowMenu={setShowUserMenu}
                      href="/moderation"
                      icon={faHammer}
                      text={"Moderation"}
                    />
                  )}
                  <StyledDropdownMenuFormButtonOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    action={signOutWrapper}
                    icon={faRightFromBracket}
                    text={"Sign out"}
                  />
                </StyledDropwdownMenu>
              </>
            ) : user === null ? (
              <StyledButtonLink
                icon={faArrowRightToBracket}
                href="/auth"
                btnClassName="btn btn-blue w-full"
                className="text-white ml-3"
                text="Sign Up"
              />
            ) : (
              <div className="w-10 h-10 rounded-full animate-pulse bg-bw4 dark:bg-bw1 ml-3 with-border"></div>
            )}
          </div>
        </div>
        {menu && (
          <div
            className="block lg:hidden w-full pt-2 text-color-secondary"
            onClick={() => setMenu(false)}
          >
            <Link
              href="https://simpictures.com/blog/"
              className="text-md py-2 block hover:text-bw1 dark:hover:text-white"
            >
              Blog
            </Link>
            <Link
              href="https://simpictures.com/docs/"
              className="text-md py-2 block hover:text-bw1 dark:hover:text-white"
            >
              About
            </Link>
          </div>
        )}
      </header>
      {user && user.status === "unverified" ? (
        <div
          className="fixed w-full bg-yellow-100/80 dark:bg-yellow-500/80 z-[5]"
          style={{ top: headerTop + 66 + "px" }}
        >
          <div className="2xl:w-[1300px] mx-1.5 sm:mx-12 xl:mx-48 2xl:mx-auto py-3">
            <span>
              Please confirm your e-mail. If you&apos;ve already done this,
              please click{" "}
              <button
                type="button"
                onClick={() => {
                  window.location.reload();
                }}
                className="underline"
              >
                here
              </button>{" "}
              to check. Please note that some functions may not work when e-mail
              is not confirmed.
            </span>
          </div>
        </div>
      ) : (
        ""
      )}
    </>
  );
}
