'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Suspense, useContext, useEffect, useRef, useState } from 'react';
import { signOut } from '@/app/actions/auth/signOut';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faRightFromBracket,
  faGear,
  faPlus,
  faHammer,
  faRightToBracket,
  faBell,
  faMoon,
  faChevronLeft,
  faCircleHalfStroke,
  faLightbulb,
  faEye,
} from '@fortawesome/free-solid-svg-icons';
import { faBell as faRegularBell } from '@fortawesome/free-regular-svg-icons';
import {
  RoundedButton,
  RoundedButtonLink,
} from '@/components/common/RoundedButton';
import {
  StyledDropwdownMenu,
  StyledDropdownMenuLinkOption,
  StyledDropdownMenuButtonOption,
} from '@/components/common/Dropdown';

import SearchBar from './SearchBar';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { Button } from '@/components/common/Button';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import useClickOutside from '@/hooks/useClickOutside';
import { ThemeContext } from '@/components/layout/ThemeWrapper';
import { displayDate } from '@/lib/utils/displayDate';
import { NotificationContext } from '../feature/notifications/NotificationWrapper';
import { AuthContext } from '../feature/auth/AuthWrapper';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { NotificationImage } from '@/components/feature/notifications/NotificationsPage';
import { Notification } from '@/types/Notification';
import { GlobalLoadingContext } from './GlobalLoadingWrapper';
import SimPicturesLogo from '@/components/layout/Logo';

/* 
This component contains header displayed on desktop
 */

export default function Header() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const notificationMenuButtonRef = useRef(null);
  const notificationMenuRef = useRef(null);
  const [notificationsMenu, setNotificationsMenu] = useState(false);
  useClickOutside(
    () => setNotificationsMenu(false),
    [notificationMenuButtonRef, notificationMenuRef],
  );
  const [inputValue, setInputValue] = useState<string>(
    (searchParams.get('q') as string) || '',
  );
  const [menu, setMenu] = useState<boolean>(false);
  const pathname = usePathname();
  const [themeMenu, setThemeMenu] = useState(false);
  const { notifications, setNotifications, notificationCount } =
    useContext(NotificationContext);
  const { themeState, setThemeState, expandHeaderHeight } =
    useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const [notificationsReadPending, setNotificationsReadPending] =
    useState(false);
  useClickOutside(() => {
    setShowUserMenu(false);
    setThemeMenu(false);
  }, [menuButtonRef, menuRef]);

  const { setGlobalLoadingWrapper } = useContext(GlobalLoadingContext);

  const readNotificationsHandler = async () => {
    if (notificationCount == 0) return;
    setNotificationsReadPending(true);
    await fetch('/api/v1/notifications/view', { method: 'POST' });
    setNotifications(
      (prevNotifications) =>
        prevNotifications &&
        prevNotifications.map((prevNotification) => ({
          ...prevNotification,
          seen: new Date(),
        })),
    );
    setNotificationsReadPending(false);
  };

  const readNotificationHandler = async (notification: Notification) => {
    if (notification.seen) return;
    await fetch('/api/v1/notifications/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: notification.id }),
    });
    setNotifications(
      (prevNotifications) =>
        prevNotifications &&
        prevNotifications.map((prevNotification) =>
          prevNotification.id === notification.id
            ? { ...prevNotification, seen: new Date() }
            : prevNotification,
        ),
    );
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setMenu(false);
        setNotificationsMenu(false);
      }
    };

    handleResize();

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  async function signOutWrapper() {
    setGlobalLoadingWrapper(true);
    setThemeState(null);
    await signOut();
    setGlobalLoadingWrapper(false);
    location.reload();
  }

  return (
    <>
      <header
        className={`w-full hidden md:block py-2.25 fixed top-0 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 x-10 z-15 px-1.5 sm:px-12 xl:px-48 2xl:px-56 ${expandHeaderHeight ? 'h-27.5' : ''}`}
      >
        {expandHeaderHeight && (
          <div className="fixed left-0 right-0 top-14.5 border-b border-sp-gray-200 dark:border-sp-gray-600" />
        )}
        <div className={`flex items-center 2xl:max-w-325 2xl:mx-auto`}>
          <div className="flex flex-row items-end">
            <Link
              href="/"
              aria-label="SimPictures home"
              className="flex items-center size-10 relative drop-shadow-xl object-cover"
            >
              <SimPicturesLogo aria-hidden />
            </Link>
            <span className="text-sp-gray-500 dark:text-sp-gray-400 text-[8px] ml-1 whitespace-nowrap">
              {process.env.NEXT_PUBLIC_APP_VERSION ?? ''}
            </span>
          </div>
          <div className={`hidden md:block absolute sm:relative ml-6`}>
            <div className="max-w-62.5">
              <Suspense>
                <SearchBar
                  onTop={true}
                  inputValue={inputValue}
                  setInputValue={setInputValue}
                />
              </Suspense>
            </div>
          </div>
          <nav
            aria-label="Main navigation"
            className="relative hidden md:flex text-sp-gray-500 dark:text-sp-gray-400 mr-auto"
          >
            <Link
              href="/blog/"
              aria-current={pathname === '/blog/' ? 'page' : undefined}
              className="text-md ml-6 hover:text-sp-gray-700 dark:hover:text-white"
            >
              Blog
            </Link>
            <Link
              href="/docs/"
              aria-current={pathname === '/docs/' ? 'page' : undefined}
              className="text-md ml-6 mr-6 hover:text-sp-gray-700 dark:hover:text-white"
            >
              About
            </Link>
          </nav>
          <div className="ml-auto md:ml-0 flex items-center relative">
            {user ? (
              <>
                <RoundedButtonLink
                  href="/upload"
                  icon={faPlus}
                  contrast
                  aria-label="Upload picture"
                  className="ml-3"
                  onClick={(e) => {
                    e.preventDefault();
                    if (pathname.startsWith('/upload')) location.reload();
                    else router.push('/upload');
                  }}
                />
                <div
                  className="ml-3 relative"
                  onClick={() => setNotificationsMenu((prev) => !prev)}
                >
                  <RoundedButton
                    icon={faRegularBell}
                    contrast
                    aria-label="Notifications"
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
                  aria-label="Open user menu"
                  aria-haspopup="menu"
                  aria-expanded={showUserMenu}
                  aria-controls="user-menu"
                  className="ml-3 rounded-full"
                  ref={menuButtonRef}
                >
                  <div className="size-9.75 relative inline-block align-top rounded-full cursor-pointer">
                    <Image
                      {...generatePfpWithPreview(
                        user.pfp,
                        user.pfp_preview_hash,
                        user.pfp_storage_version,
                        'small',
                      )}
                      fill
                      alt={`${user.username}'s profile picture`}
                      className="rounded-full"
                    />
                  </div>
                </button>
              </>
            ) : user === null ? (
              <Button
                icon={faRightToBracket}
                href="/auth"
                variant="blue"
                text="Log in"
              />
            ) : (
              <div className="w-10 h-10 rounded-full animate-pulse bg-sp-gray-300 dark:bg-sp-gray-700 ml-3 border border-sp-gray-200 dark:border-sp-gray-600"></div>
            )}
          </div>
        </div>
        {menu && (
          <nav
            aria-label="Main navigation"
            className="block lg:hidden w-full pt-2 text-sp-gray-500 dark:text-sp-gray-400"
            onClick={() => setMenu(false)}
            ref={menuButtonRef}
          >
            <Link
              href="/blog/"
              aria-current={pathname === '/blog/' ? 'page' : undefined}
              className="text-md py-2 block hover:text-sp-gray-700 dark:hover:text-white"
            >
              Blog
            </Link>
            <Link
              href="/docs/"
              aria-current={pathname === '/docs/' ? 'page' : undefined}
              className="text-md py-2 block hover:text-sp-gray-700 dark:hover:text-white"
            >
              About
            </Link>
          </nav>
        )}
      </header>
      <div
        className={`fixed right-12 xl:right-48 2xl:right-standard z-20 ${user && notificationsMenu ? 'hidden md:block animate-fade-in-down' : 'hidden'}`}
        style={{ top: '8px' }}
        ref={notificationMenuRef}
      >
        <div
          className={`w-96 absolute z-10 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 border border-sp-gray-200 dark:border-sp-gray-600 rounded-xl overflow-hidden top-16 right-0 h-96 overflow-y-scroll [&::-webkit-scrollbar]:bg-transparent [&::-webkit-scrollbar]:rounded-xl [&::-webkit-scrollbar]:w-1.5 [&::-webkit-thumb]:bg-sp-gray-300 dark:[&::-webkit-thumb]:bg-sp-gray-500 [&::-webkit-thumb]:rounded-xl ${notifications && notifications.length != 0 && 'bg-linear-to-t from-black/5 to-20% to-transparent'}`}
        >
          <div className="mx-4 my-3 flex items-center gap-2">
            <div className="grow">
              <Link
                href="/notifications/"
                className="text-sp-gray-500 dark:text-sp-gray-400"
                onClick={() => setNotificationsMenu(false)}
              >
                {notificationCount} unread notifications
              </Link>
            </div>
            {!notificationsReadPending ? (
              <RoundedButton
                icon={faEye}
                size="sm"
                aria-label="Mark all as read"
                onClick={readNotificationsHandler}
                className="bg-transparent!"
              />
            ) : (
              <LoadingAnimationCircle size="sm" />
            )}
            <RoundedButtonLink
              icon={faGear}
              size="sm"
              href="/settings/notifications/"
              aria-label="Notification settings"
              className="bg-transparent!"
              onClick={() => setNotificationsMenu(false)}
            />
          </div>
          <div
            className={`flex flex-col gap-4 my-4 ${!notifications || (notifications.length === 0 && 'items-center mt-28')}`}
          >
            {!notifications && (
              <LoadingAnimationCircle size="sm" className="mt-28" />
            )}
            {notifications && notifications.length === 0 && (
              <>
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faBell}
                  className="size-12 text-sp-gray-500 dark:text-sp-gray-400"
                />
                <span className="text-sp-gray-500 dark:text-sp-gray-400">
                  No notifications yet
                </span>
              </>
            )}
            {notifications &&
              notifications.map((notification, index) => (
                <Link
                  href={notification.link}
                  className="mx-4 flex gap-4 items-center"
                  key={notification.id + '-' + index}
                  onClick={async (e) => {
                    e.preventDefault();
                    setNotificationsMenu(false);
                    readNotificationHandler(notification);
                    router.push(notification.link);
                  }}
                  onMouseDown={async (e) => {
                    if (e.button != 1) return;
                    readNotificationHandler(notification);
                  }}
                >
                  {notification.image && (
                    <NotificationImage image={notification.image} />
                  )}
                  <div className="text-sm grow">
                    <span
                      className={`block ${!notification.seen && 'font-bold'}`}
                    >
                      {notification.content}
                    </span>
                    <span className="block text-sp-gray-500 dark:text-sp-gray-400">
                      {displayDate(new Date(notification.created_at))}
                    </span>
                  </div>
                  {!notification.seen && (
                    <div className="inline-block bg-sp-blue-400 w-2 h-2 rounded-full mr-2 border-box shrink-0"></div>
                  )}
                </Link>
              ))}
          </div>
        </div>
      </div>
      {user && (
        <div
          className="hidden md:block fixed right-12 xl:right-48 2xl:right-standard z-20"
          style={{ top: '8px' }}
        >
          <div className="relative mt-14 z-20">
            <StyledDropwdownMenu
              showMenu={showUserMenu}
              setShowMenu={setShowUserMenu}
              ref={menuRef}
              id="user-menu"
              triggerRef={menuButtonRef}
            >
              {!themeMenu && (
                <>
                  <Link
                    role="menuitem"
                    tabIndex={-1}
                    href={'/member/' + user.username}
                    onClick={() => setShowUserMenu(false)}
                    className="w-full flex gap-3 items-center px-3 py-2 relative active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-left"
                  >
                    <div className="w-10 h-10 relative inline-block align-top rounded-full shrink-0">
                      <Image
                        {...generatePfpWithPreview(
                          user.pfp,
                          user.pfp_preview_hash,
                          user.pfp_storage_version,
                          'small',
                        )}
                        fill
                        alt={`${user.username}'s profile picture`}
                        className="rounded-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block font-bold">{user.username}</span>
                      <span className="block text-sp-gray-500 dark:text-sp-gray-400 text-sm truncate">
                        {user.quick_bio}
                      </span>
                    </div>
                  </Link>
                  <StyledDropdownMenuLinkOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    href="/settings/profile"
                    icon={faGear}
                    text={'Settings'}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeMenu(true)}
                    icon={faMoon}
                    text={'Theme'}
                  />
                  {user.status === 'moderator' && (
                    <StyledDropdownMenuLinkOption
                      showMenu={showUserMenu}
                      setShowMenu={setShowUserMenu}
                      href="/moderation"
                      icon={faHammer}
                      text={'Moderation'}
                    />
                  )}
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    setShowMenu={setShowUserMenu}
                    onClick={signOutWrapper}
                    icon={faRightFromBracket}
                    text={'Sign out'}
                  />
                </>
              )}
              {themeMenu && (
                <>
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeMenu(false)}
                    icon={faChevronLeft}
                    text={'Back'}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeState(null)}
                    icon={faCircleHalfStroke}
                    text={'System preference'}
                    className={`${themeState === null && 'text-sp-blue-600!'}`}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeState('light')}
                    icon={faLightbulb}
                    text={'Light'}
                    className={`${themeState === 'light' && 'text-sp-blue-600!'}`}
                  />
                  <StyledDropdownMenuButtonOption
                    showMenu={showUserMenu}
                    onClick={() => setThemeState('dark')}
                    icon={faMoon}
                    text={'Dark'}
                    className={`${themeState === 'dark' && 'text-sp-blue-600!'}`}
                  />
                </>
              )}
            </StyledDropwdownMenu>
          </div>
        </div>
      )}
    </>
  );
}
