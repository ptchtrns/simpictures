"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { signOut } from "@/app/actions/auth/signOut";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faRightFromBracket,
  faGear,
  faPlus,
  faHammer,
  faChevronDown,
  faHome,
  faRightToBracket,
  faBell,
  faMoon,
  faChevronLeft,
  faCircleHalfStroke,
  faLightbulb,
  faChevronRight,
  faNewspaper,
  faCircleQuestion,
  faEye,
  faCircle,
  faCheck,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { faBell as faRegularBell } from "@fortawesome/free-regular-svg-icons";
import {
  RoundedButton,
  RoundedButtonLink,
  SmallRoundedButton,
  SmallRoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuLinkOption,
  StyledDropdownMenuButtonOption,
} from "@/app/components/styledComponents/Dropdown";

import SearchBar from "./SearchBar";
import { pfpWithPreview } from "@/lib/profileImages";
import {
  StyledButton,
  StyledButtonLink,
} from "@/app/components/styledComponents/StyledButton";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useClickOutside from "@/lib/useClickOutside";
import TopLoadingBar from "@/app/components/TopLoadingBar";
import { ThemeContext } from "@/app/components/ThemeWrapper";
import { displayDate } from "@/lib/displayDate";
import { NotificationContext } from "./NotificationWrapper";
import { AuthContext } from "./AuthWrapper";
import { SmallLoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import Modal from "@/app/components/Modal";
import Changelog from "./Changelog";
import viewChangelog from "@/app/actions/user/viewChangelog";
import { NotificationImage } from "../notifications/NotificationsPage";
import { useAppState } from "@/store/headerState";
import axios from "axios";

/**
 *
 * Header
 *
 */

export default function AppHeader() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => {
    setShowUserMenu(false);
    setThemeMenu(false);
  }, [menuButtonRef, menuRef]);
  const notificationMenuButtonRef = useRef(null);
  const notificationMenuRef = useRef(null);
  useClickOutside(
    () => setNotificationsMenu(false),
    [notificationMenuButtonRef, notificationMenuRef],
  );
  const [onTop, setOnTop] = useState<boolean>(true);
  const [inputValue, setInputValue] = useState<string>(
    (searchParams.get("q") as string) || "",
  );
  const [headerTop, setHeaderTop] = useState(0);
  const [menu, setMenu] = useState<boolean>(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const pathname = usePathname();
  const [mobileTab, setMobileTab] = useState<
    "home" | "find" | "upload" | "menu" | null
  >(null);
  const [themeMenuMobile, setThemeMenuMobile] = useState(false);
  const [themeMenu, setThemeMenu] = useState(false);
  const [moreMenu, setMoreMenu] = useState(false);
  const [notificationsMenu, setNotificationsMenu] = useState(false);
  const { notifications, setNotifications, notificationCount } =
    useContext(NotificationContext);
  const { themeState, setThemeState } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);

  const [changelogViewed, setChangelogViewed] = useState(true);
  const [changelogModal, setChangelogModal] = useState(false);
  // If changelog is not viewed, show changelog modal
  useEffect(() => {
    if (!changelogViewed) setChangelogModal(true);
  }, [changelogViewed]);
  // if changelog is not viewed, set value to false
  useEffect(() => {
    if (user && !user.changelog_viewed) setChangelogViewed(false);
  }, [user]);
  // Once changelog is viewed, send a request to change set the changelog_viewed to true
  useEffect(() => {
    if (changelogViewed === false && changelogModal === true) viewChangelog();
  }, [changelogViewed, changelogModal]);

  const setHeaderPosition = useAppState((state) => state.setValue);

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
      setHeaderPosition(headerTop + 62); // 66px is height of the header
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
  }, [headerTop, setHeaderPosition]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenu(false);
      }
      if (window.innerWidth < 768) {
        setMenu(false);
        setNotificationsMenu(false);
      }
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const updateMobileMenuIndicator = useCallback(() => {
    if (mobileMenu || themeMenuMobile) {
      setMobileTab("menu");
    } else if (pathname.startsWith("/find")) {
      setMobileTab("find");
    } else if (pathname.startsWith("/upload")) {
      setMobileTab("upload");
    } else if (pathname === "/" || pathname === "") {
      setMobileTab("home");
    } else {
      setMobileTab(null);
    }
  }, [pathname, mobileMenu, themeMenuMobile]);

  useEffect(() => {
    updateMobileMenuIndicator();
  }, [pathname, mobileMenu, updateMobileMenuIndicator]);

  async function signOutWrapper() {
    setThemeState(null);
    setMobileMenu(false);
    await signOut();
    location.reload();
  }

  return (
    <>
      <TopLoadingBar />
      <header
        className={`w-full hidden md:block py-3 fixed bg-sp-gray-100 dark:bg-sp-gray-900 x-10 z-[20] px-1.5 sm:px-12 xl:px-48 2xl:px-56`}
        style={{ top: headerTop + "px" }}
      >
        <div className={`flex items-center 2xl:max-w-[1300px] 2xl:mx-auto`}>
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
              href="/blog/"
              className="text-md ml-8 hover:text-sp-gray-700 dark:hover:text-white"
            >
              Blog
            </Link>
            <Link
              href="/docs/"
              className="text-md ml-8 mr-8 hover:text-sp-gray-700 dark:hover:text-white"
            >
              About
            </Link>
          </div>
          <div className="ml-auto md:ml-0 flex items-center relative">
            {user ? (
              <>
                <RoundedButtonLink
                  href="/upload"
                  icon={faPlus}
                  contrast
                  className="ml-3"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pathname.startsWith("/upload")) location.reload();
                    else router.push("/upload");
                  }}
                />
                <div
                  className="ml-3 relative"
                  onClick={() => setNotificationsMenu((prev) => !prev)}
                >
                  <RoundedButton
                    icon={faRegularBell}
                    contrast
                    ref={notificationMenuButtonRef}
                  />
                  {notificationCount > 0 && (
                    <div className="absolute right-0 bottom-0 text-xs bg-sp-blue-400 text-white size-4 rounded-full flex justify-center items-center cursor-pointer">
                      <span className="">{notificationCount}</span>
                    </div>
                  )}
                </div>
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
              </>
            ) : user === null ? (
              <StyledButtonLink
                icon={faRightToBracket}
                href="/auth"
                btnClassName="btn btn-blue w-full"
                className="text-white ml-3"
                text="Log in"
              />
            ) : (
              <div className="w-10 h-10 rounded-full animate-pulse bg-sp-gray-300 dark:bg-sp-gray-700 ml-3 with-border"></div>
            )}
          </div>
        </div>
        {menu && (
          <div
            className="block lg:hidden w-full pt-2 text-color-secondary"
            onClick={() => setMenu(false)}
            ref={menuButtonRef}
          >
            <Link
              href="/blog/"
              className="text-md py-2 block hover:text-sp-gray-700 dark:hover:text-white"
            >
              Blog
            </Link>
            <Link
              href="/docs/"
              className="text-md py-2 block hover:text-sp-gray-700 dark:hover:text-white"
            >
              About
            </Link>
          </div>
        )}
      </header>
      <Modal isOpen={changelogModal} setIsOpen={setChangelogModal}>
        <Changelog closeModal={() => setChangelogModal(false)} />
        <StyledButton
          text="Awesome!"
          icon={faCheck}
          onClick={() => setChangelogModal(false)}
          buttonClassName="btn btn-green"
          className="text-white mt-4 inline-block"
        />
      </Modal>
      <div
        className={`fixed right-12 xl:right-48 2xl:right-standard z-10 ${user && notificationsMenu ? "hidden md:block animate-fade-in-down" : "hidden"}`}
        style={{ top: headerTop + 8 + "px" }}
        ref={notificationMenuRef}
      >
        <div className={`w-96 absolute z-10 backdrop-blur-3xl bg-sp-gray-100/[.92] dark:bg-sp-gray-900/[.92] with-border with-rounded overflow-hidden top-16 right-0 h-96 overflow-y-scroll styled-scrollbar ${notifications && notifications.length != 0 && "bg-gradient-to-t from-black/5 to-20% to-transparent"}`}>
          <div className="mx-4 my-3 flex items-center gap-2">
            <div className="grow">
              <Link
                href="/notifications/"
                className="text-color-secondary"
                onClick={() => setNotificationsMenu(false)}
              >
                {notificationCount} unread notifications
              </Link>
            </div>
            <SmallRoundedButton
              icon={faEye}
              className="!bg-transparent"
              onClick={async () => {
                await axios.post(
                  `/api/v1/notifications/view`
                );
                setNotifications(
                  (prevNotifications) =>
                    prevNotifications &&
                    prevNotifications.map((prevNotification) => ({
                      ...prevNotification,
                      seen: new Date(),
                    })),
                );
              }}
            />
            <SmallRoundedButtonLink
              icon={faGear}
              href="/settings/notifications/"
              className="!bg-transparent"
              onClick={() => setNotificationsMenu(false)}
            />
          </div>
          <div
            className={`flex flex-col gap-4 my-4 ${!notifications || (notifications.length === 0 && "items-center mt-28")}`}
          >
            {!notifications && (
              <div className="mt-28">
                <SmallLoadingAnimationCircle />
              </div>
            )}
            {notifications && notifications.length === 0 && (
              <>
                <FontAwesomeIcon
                  icon={faBell}
                  className="size-12 text-color-secondary"
                />
                <span className="text-color-secondary">
                  No notifications yet
                </span>
              </>
            )}
            {notifications &&
              notifications.map((notification, index) => (
                <Link
                  href={notification.link}
                  className="mx-4 flex gap-4 items-center"
                  key={notification.id + "-" + index}
                  onClick={async (e) => {
                    e.preventDefault();
                    setNotificationsMenu(false);
                    if (!notification.seen) {
                      await axios.post(
                        `/api/v1/notifications/view`,
                        {
                          id: notification.id
                        }
                      );
                      setNotifications(
                        (prevNotifications) =>
                          prevNotifications &&
                          prevNotifications.map((prevNotification) =>
                            prevNotification.id === notification.id
                              ? { ...prevNotification, seen: new Date() }
                              : prevNotification,
                          ),
                      );
                    }
                    router.push(notification.link);
                  }}
                  onMouseDown={async (e) => {
                    if (e.button === 1 && !notification.seen) {
                      await axios.post(
                        `/api/v1/notifications/view`,
                        {
                          id: notification.id
                        }
                      );
                      setNotifications(
                        (prevNotifications) =>
                          prevNotifications &&
                          prevNotifications.map((prevNotification) =>
                            prevNotification.id === notification.id
                              ? { ...prevNotification, seen: new Date() }
                              : prevNotification,
                          ),
                      );
                    }
                  }}
                >
                  {notification.image && (
                    <NotificationImage image={notification.image} />
                  )}
                  <div className="text-sm grow">
                    <span
                      className={`block ${!notification.seen && "font-bold"}`}
                    >
                      {notification.content}
                    </span>
                    <span className="block text-color-secondary">
                      {displayDate(new Date(notification.created_at))}
                    </span>
                  </div>
                  <FontAwesomeIcon
                    icon={faCircle}
                    className={`text-sp-blue-400 size-2 ${notification.seen && "hidden"}`}
                  />
                </Link>
              ))}
          </div>
        </div>
      </div>
      {user && (
        <div
          className="hidden md:block fixed right-12 xl:right-48 2xl:right-standard z-10"
          style={{ top: headerTop + 8 + "px" }}
        >
          <div className="relative mt-14 z-20">
            <StyledDropwdownMenu
              showMenu={showUserMenu}
              setShowMenu={setShowUserMenu}
              ref={menuRef}
            >
              {!themeMenu && (
                <>
                  <Link
                    href={"/member/" + user.username}
                    onClick={() => setShowUserMenu(false)}
                    className="w-full flex gap-3 items-center px-3 py-2 relative active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-left"
                  >
                    <div className="w-10 h-10 relative inline-block align-top rounded-full shrink-0">
                      <Image
                        {...pfpWithPreview(user.pfp, user.pfp_preview_hash)}
                        fill
                        alt="profile picture"
                        className="rounded-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block font-bold">{user.username}</span>
                      <span className="block text-color-secondary text-sm truncate">
                        {user.quick_bio}
                      </span>
                    </div>
                  </Link>
                  <StyledDropdownMenuLinkOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    href="/settings"
                    icon={faGear}
                    text={"Settings"}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeMenu(true)}
                    icon={faMoon}
                    text={"Theme"}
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
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    onClick={signOutWrapper}
                    icon={faRightFromBracket}
                    text={"Sign out"}
                  />
                </>
              )}
              {themeMenu && (
                <>
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeMenu(false)}
                    icon={faChevronLeft}
                    text={"Back"}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeState(null)}
                    icon={faCircleHalfStroke}
                    text={"System preference"}
                    className={`${themeState === null && "!text-sp-blue-600"}`}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeState("light")}
                    icon={faLightbulb}
                    text={"Light"}
                    className={`${themeState === "light" && "!text-sp-blue-600"}`}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeState("dark")}
                    icon={faMoon}
                    text={"Dark"}
                    className={`${themeState === "dark" && "!text-sp-blue-600"}`}
                  />
                </>
              )}
            </StyledDropwdownMenu>
          </div>
        </div>
      )}
      {mobileMenu && (
        <div className="fixed md:hidden left-3 sm:left-14 right-3 sm:right-14 bottom-20 backdrop-blur-3xl bg-sp-gray-100/[.92] dark:bg-sp-gray-900/[.92] with-border with-rounded z-10 flex flex-col py-3 px-3 animate-fade-in-up">
          {user && !themeMenuMobile && !moreMenu && (
            <>
              <Link
                href={"/member/" + user.username}
                onClick={() => setMobileMenu(false)}
                className="flex flex-row gap-4 w-full items-center active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded px-4 py-4 mb-2"
              >
                <div className="w-12 h-12 relative block align-top rounded-full shrink-0">
                  <Image
                    {...pfpWithPreview(user.pfp, user.pfp_preview_hash)}
                    fill
                    alt="profile picture"
                    className="rounded-full"
                  />
                </div>
                <div>
                  <span className="text-lg font-bold block">
                    {user.username}
                  </span>
                  <p className="block text-sm line-clamp-1 text-color-secondary">
                    {user.quick_bio}
                  </p>
                </div>
              </Link>
              <Link
                href="/notifications/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faBell} className="mx-3 w-6" />
                <span>
                  Notifications
                  {notificationCount > 0 && (
                    <span className="text-sp-blue-400">
                      &nbsp;{notificationCount}
                    </span>
                  )}
                </span>
              </Link>
              <Link
                href="/settings/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faGear} className="mx-3 w-6" />
                <span>Settings</span>
              </Link>
              <button
                onClick={() => setMoreMenu(true)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faChevronRight} className="mx-3 w-6" />
                <span>More</span>
              </button>
            </>
          )}
          {!themeMenuMobile && moreMenu && (
            <>
              <button
                onClick={() => setMoreMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="mx-3 w-6" />
                <span>Back</span>
              </button>
              <button
                onClick={() => {
                  setThemeMenuMobile(true);
                  setMoreMenu(false);
                }}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faMoon} className="mx-3 w-6" />
                <span>Theme</span>
              </button>
              {user?.status === "moderator" && (
                <Link
                  href="/moderation/"
                  onClick={() => setMobileMenu(false)}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
                >
                  <FontAwesomeIcon icon={faHammer} className="mx-3 w-6" />
                  <span>Moderation</span>
                </Link>
              )}
              <Link
                href="/blog/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faNewspaper} className="mx-3 w-6" />
                <span>Blog</span>
              </Link>
              <Link
                href="/docs/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faCircleQuestion} className="mx-3 w-6" />
                <span>About</span>
              </Link>
              {user && (
                <button
                  onClick={() => signOutWrapper()}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
                >
                  <FontAwesomeIcon
                    icon={faRightFromBracket}
                    className="mx-3 w-6"
                  />
                  <span>Log out</span>
                </button>
              )}
            </>
          )}
          {themeMenuMobile && !moreMenu && (
            <>
              <button
                onClick={() => {
                  setThemeMenuMobile(false);
                  setMoreMenu(true);
                }}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faChevronLeft} className="mx-3 w-6" />
                <span>Back</span>
              </button>
              <button
                onClick={() => setThemeState(null)}
                className={`flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded ${themeState === null ? "text-sp-blue-600" : "text-color-secondary"}`}
              >
                <FontAwesomeIcon
                  icon={faCircleHalfStroke}
                  className="mx-3 w-6"
                />
                <span>System preference</span>
              </button>
              <button
                onClick={() => setThemeState("light")}
                className={`flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded ${themeState === "light" ? "text-sp-blue-600" : "text-color-secondary"}`}
              >
                <FontAwesomeIcon icon={faLightbulb} className="mx-3 w-6" />
                <span>Light</span>
              </button>
              <button
                onClick={() => setThemeState("dark")}
                className={`flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded ${themeState === "dark" ? "text-sp-blue-600" : "text-color-secondary"}`}
              >
                <FontAwesomeIcon icon={faMoon} className="mx-3 w-6" />
                <span>Dark</span>
              </button>
            </>
          )}
          {!user && !themeMenuMobile && !moreMenu && (
            <>
              <Link
                href="/auth/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faRightToBracket} className="mx-3 w-6" />
                <span>Log in</span>
              </Link>
              <button
                onClick={() => setMoreMenu(true)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 with-rounded text-color-secondary"
              >
                <FontAwesomeIcon icon={faChevronRight} className="mx-3 w-6" />
                <span>More</span>
              </button>
            </>
          )}
        </div>
      )}
      <div className="fixed bottom-0 left-0 right-0 h-24 md:hidden z-10">
        <div
          style={{
            position: "absolute",
            inset: 0,
            backdropFilter: "blur(1px)",
            maskImage:
              "linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 1) 75%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 1) 75%)",
          }}
        />
      </div>
      <div className="fixed md:hidden bottom-3 left-3 sm:left-14 right-3 sm:right-14 rounded-xl h-14 z-20 backdrop-blur-3xl bg-sp-gray-100/[.92] dark:bg-sp-gray-900/[.92] flex items-center with-border">
        <Link
          href="/"
          onClick={() => {
            setMobileTab("home");
            setMobileMenu(false);
          }}
          className={`${mobileTab === "home" ? "text-sp-gray-700 dark:text-sp-gray-300" : "text-color-secondary"} flex-1 flex flex-col items-center`}
        >
          <FontAwesomeIcon
            icon={faHome}
            className={`block text-lg ${mobileTab === "home" && "mt-1"}`}
          />
          {mobileTab === "home" && (
            <span className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded w-3"></span>
          )}
        </Link>
        <Link
          href="/find"
          onClick={() => {
            setMobileTab("find");
            setMobileMenu(false);
          }}
          className={`${mobileTab === "find" ? "text-sp-gray-700 dark:text-sp-gray-300" : "text-color-secondary"} flex-1 flex flex-col items-center`}
        >
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            className={`block text-lg ${mobileTab === "find" && "mt-1"}`}
          />
          {mobileTab === "find" && (
            <span className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded w-3"></span>
          )}
        </Link>
        <Link
          href="/upload/"
          onClick={(e) => {
            e.preventDefault();
            if (pathname.startsWith("/upload")) location.reload();
            else router.push("/upload");
            setMobileTab("upload");
            setMobileMenu(false);
          }}
          className={`${mobileTab === "upload" ? "text-sp-gray-700 dark:text-sp-gray-300" : "text-color-secondary"} flex-1 flex flex-col items-center`}
        >
          <FontAwesomeIcon
            icon={faPlus}
            className={`block text-xl ${mobileTab === "upload" && "mt-1"}`}
          />
          {mobileTab === "upload" && (
            <span className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded w-3"></span>
          )}
        </Link>
        {user ? (
          <button
            onClick={() => {
              setMobileMenu((prev) => !prev);
              setThemeMenuMobile(false);
              setMoreMenu(false);
            }}
            className={`${mobileTab === "menu" ? "text-sp-gray-700 dark:text-sp-gray-300" : "text-color-secondary"} flex-1 flex flex-col items-center`}
          >
            <div
              className={`w-7 h-7 relative inline-block align-top rounded-full ${mobileTab === "menu" && "mt-1"}`}
            >
              <Image
                {...pfpWithPreview(user.pfp, user.pfp_preview_hash)}
                fill
                alt="profile picture"
                className="rounded-full"
              />
              {notificationCount > 0 && (
                <div className="absolute right-[-2px] bottom-[-2px] text-[10px] bg-sp-blue-400 text-white size-3.5 rounded-full flex justify-center items-center cursor-pointer">
                  <span className="">{notificationCount}</span>
                </div>
              )}
            </div>
            {mobileTab === "menu" && (
              <span className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded w-3"></span>
            )}
          </button>
        ) : user === null ? (
          <button
            onClick={() => {
              setMobileMenu((prev) => !prev);
              setThemeMenuMobile(false);
              setMoreMenu(false);
            }}
            className={`${mobileTab === "menu" ? "text-sp-gray-700 dark:text-sp-gray-300" : "text-color-secondary"} flex-1 flex flex-col items-center`}
          >
            <FontAwesomeIcon
              icon={faUser}
              className={`block text-lg ${mobileTab === "find" && "mt-1"}`}
            />
            {notificationCount > 0 && (
              <div className="absolute right-[-2px] bottom-[-2px] text-[10px] bg-sp-blue-400 text-white size-3.5 rounded-full flex justify-center items-center cursor-pointer">
                <span className="">{notificationCount}</span>
              </div>
            )}
            {mobileTab === "menu" && (
              <span className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded w-3"></span>
            )}
          </button>
        ) : (
          <div
            className={`${mobileTab === "menu" ? "text-sp-gray-700 dark:text-sp-gray-300" : "text-color-secondary"} flex-1 flex flex-col items-center`}
          >
            <div className="w-7 h-7 rounded-full animate-pulse bg-sp-gray-300 dark:bg-sp-gray-700 with-border"></div>
          </div>
        )}
      </div>
    </>
  );
}
