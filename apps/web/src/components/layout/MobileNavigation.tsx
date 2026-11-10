'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useContext, useEffect, useState } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass,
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
  faChevronRight,
  faNewspaper,
  faCircleQuestion,
  faHeart,
  faUser,
  faDatabase,
} from '@fortawesome/free-solid-svg-icons';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { usePathname, useRouter } from 'next/navigation';
import { ThemeContext } from '@/components/layout/ThemeWrapper';
import { NotificationContext } from '../feature/notifications/NotificationWrapper';
import { AuthContext } from './AuthWrapper';
import {
  sessionUserCanOpenModeration,
  sessionUserIsDatabaseManager,
} from '@/lib/utils/authPredicates';
import { GlobalLoadingContext } from './GlobalLoadingWrapper';
import SimPicturesLogo from './Logo';
import BlockElement from '@/components/common/BlockElement';
import { databaseMenuLinks } from './databaseMenuLinks';

/*
This component contains bottom navigation menu displayed on mobile
 */

const MobileNavigation = () => {
  const router = useRouter();
  const [mobileMenu, setMobileMenu] = useState(false);
  const pathname = usePathname();
  const [mobileTab, setMobileTab] = useState<
    'home' | 'find' | 'upload' | 'menu' | null
  >(null);
  // Level of the open menu, More holds Theme and Database
  const [menuLevel, setMenuLevel] = useState<
    'main' | 'more' | 'theme' | 'database'
  >('main');
  const { notificationCount, notificationLabel } =
    useContext(NotificationContext);
  const { themeState, setThemeState, expandHeaderHeight } =
    useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const { setGlobalLoadingWrapper } = useContext(GlobalLoadingContext);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenu(false);
      }
    };

    handleResize();

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    if (mobileMenu || menuLevel === 'theme') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMobileTab('menu');
    } else if (pathname.startsWith('/find')) {
      setMobileTab('find');
    } else if (pathname.startsWith('/upload')) {
      setMobileTab('upload');
    } else if (pathname === '/' || pathname === '') {
      setMobileTab('home');
    } else {
      setMobileTab(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, mobileMenu, setMobileTab]);

  async function signOutWrapper() {
    setGlobalLoadingWrapper(true);
    setThemeState(null);
    setMobileMenu(false);
    await fetch('/api/v1/auth/sign-out', { method: 'POST' });
    setGlobalLoadingWrapper(false);
    location.reload();
  }

  return (
    <>
      {expandHeaderHeight && (
        <div className="fixed md:hidden left-0 top-0 w-full h-13 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 z-15"></div>
      )}
      {mobileMenu && (
        <BlockElement
          bgVariant="glass"
          className="fixed md:hidden left-3 sm:left-14 right-3 sm:right-14 bottom-20 z-10 flex flex-col py-3 px-3 animate-fade-in-up"
        >
          {user && menuLevel === 'main' && (
            <>
              <Link
                href={'/member/' + user.username}
                onClick={() => setMobileMenu(false)}
                className="flex flex-row gap-4 w-full items-center active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl px-4 py-4 mb-2"
              >
                <div className="w-12 h-12 relative block align-top rounded-full shrink-0">
                  <Image
                    {...generatePfpWithPreview(
                      user.pfp,
                      user.pfpPreviewHash,
                      user.pfpStorageVersion,
                      'small',
                    )}
                    fill
                    alt={`${user.username}'s profile picture`}
                    className="rounded-full"
                  />
                </div>
                <div>
                  <span className="text-lg font-bold block">
                    {user.username}
                  </span>
                  <p className="block text-sm line-clamp-1 text-sp-gray-500 dark:text-sp-gray-400">
                    {user.quickBio}
                  </p>
                </div>
              </Link>
              <Link
                href="/notifications/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faBell}
                  className="mx-3 w-6"
                />
                <span>
                  Notifications
                  {notificationCount > 0 && (
                    <span className="text-sp-blue-400">
                      &nbsp;{notificationLabel}
                    </span>
                  )}
                </span>
              </Link>
              <Link
                href="/settings/profile/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faGear}
                  className="mx-3 w-6"
                />
                <span>Settings</span>
              </Link>
              <button
                onClick={() => setMenuLevel('more')}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faChevronRight}
                  className="mx-3 w-6"
                />
                <span>More</span>
              </button>
            </>
          )}
          {menuLevel === 'more' && (
            <>
              <button
                onClick={() => setMenuLevel('main')}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faChevronLeft}
                  className="mx-3 w-6"
                />
                <span>Back</span>
              </button>
              {user && (
                <button
                  onClick={() => setMenuLevel('theme')}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={faMoon}
                    className="mx-3 w-6"
                  />
                  <span>Theme</span>
                </button>
              )}
              {sessionUserCanOpenModeration(user) && (
                <Link
                  href="/moderation/"
                  onClick={() => setMobileMenu(false)}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={faHammer}
                    className="mx-3 w-6"
                  />
                  <span>Moderation</span>
                </Link>
              )}
              {sessionUserIsDatabaseManager(user) && (
                <button
                  onClick={() => setMenuLevel('database')}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={faDatabase}
                    className="mx-3 w-6"
                  />
                  <span>Database</span>
                </button>
              )}
              <Link
                href="/blog/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faNewspaper}
                  className="mx-3 w-6"
                />
                <span>Blog</span>
              </Link>
              <Link
                href="/docs/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faCircleQuestion}
                  className="mx-3 w-6"
                />
                <span>About</span>
              </Link>
              <Link
                href="/support"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faHeart}
                  className="mx-3 w-6"
                />
                <span>Support</span>
              </Link>
              {user && (
                <button
                  onClick={() => signOutWrapper()}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={faRightFromBracket}
                    className="mx-3 w-6"
                  />
                  <span>Log out</span>
                </button>
              )}
            </>
          )}
          {menuLevel === 'database' && (
            <>
              <button
                onClick={() => setMenuLevel('more')}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faChevronLeft}
                  className="mx-3 w-6"
                />
                <span>Back</span>
              </button>
              {databaseMenuLinks.map(({ href, icon, text }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenu(false)}
                  className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={icon}
                    className="mx-3 w-6"
                  />
                  <span>{text}</span>
                </Link>
              ))}
            </>
          )}
          {menuLevel === 'theme' && (
            <>
              <button
                onClick={() => setMenuLevel('more')}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faChevronLeft}
                  className="mx-3 w-6"
                />
                <span>Back</span>
              </button>
              <button
                onClick={() => setThemeState(null)}
                className={`flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl ${themeState === null ? 'text-sp-blue-600' : 'text-sp-gray-500 dark:text-sp-gray-400'}`}
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faCircleHalfStroke}
                  className="mx-3 w-6"
                />
                <span>System preference</span>
              </button>
              <button
                onClick={() => setThemeState('light')}
                className={`flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl ${themeState === 'light' ? 'text-sp-blue-600' : 'text-sp-gray-500 dark:text-sp-gray-400'}`}
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faLightbulb}
                  className="mx-3 w-6"
                />
                <span>Light</span>
              </button>
              <button
                onClick={() => setThemeState('dark')}
                className={`flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl ${themeState === 'dark' ? 'text-sp-blue-600' : 'text-sp-gray-500 dark:text-sp-gray-400'}`}
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faMoon}
                  className="mx-3 w-6"
                />
                <span>Dark</span>
              </button>
            </>
          )}
          {!user && menuLevel === 'main' && (
            <>
              <Link
                href="/auth/"
                onClick={() => setMobileMenu(false)}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faRightToBracket}
                  className="mx-3 w-6"
                />
                <span>Log in</span>
              </Link>
              <button
                onClick={() => setMenuLevel('more')}
                className="flex flex-row items-center py-3 px-2 gap-6 active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400"
              >
                <FontAwesomeIcon
                  aria-hidden="true"
                  icon={faChevronRight}
                  className="mx-3 w-6"
                />
                <span>More</span>
              </button>
            </>
          )}
        </BlockElement>
      )}
      <div className="fixed bottom-0 left-0 right-0 h-24 md:hidden z-10 bg-linear-to-t from-black/10 to-transparent"></div>
      <nav
        aria-label="Mobile navigation"
        className="fixed md:hidden bottom-3 left-3 sm:left-14 right-3 sm:right-14 rounded-xl h-14 z-20 backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 flex items-center border border-sp-gray-200 dark:border-sp-gray-600"
      >
        <Link
          href="/"
          aria-label="Home"
          aria-current={mobileTab === 'home' ? 'page' : undefined}
          onClick={() => {
            setMobileTab('home');
            setMobileMenu(false);
          }}
          className={`${mobileTab === 'home' ? 'text-sp-gray-700 dark:text-sp-gray-300' : 'text-sp-gray-500 dark:text-sp-gray-400'} flex-1 flex flex-col items-center`}
        >
          <div className="relative inline-flex items-end">
            <SimPicturesLogo height="24" width="24" className="ml-4" />
            <span className="text-sp-gray-500 dark:text-sp-gray-400 text-[8px] ml-1 whitespace-nowrap leading-none mb-px">
              {process.env.NEXT_PUBLIC_APP_VERSION ?? ''}
            </span>
          </div>
        </Link>
        <Link
          href="/find"
          aria-label="Find"
          aria-current={mobileTab === 'find' ? 'page' : undefined}
          onClick={() => {
            setMobileTab('find');
            setMobileMenu(false);
          }}
          className={`${mobileTab === 'find' ? 'text-sp-gray-700 dark:text-sp-gray-300' : 'text-sp-gray-500 dark:text-sp-gray-400'} flex-1 flex flex-col items-center`}
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faMagnifyingGlass}
            className={`block text-lg ${mobileTab === 'find' && 'mt-1'}`}
          />
          {mobileTab === 'find' && (
            <span
              aria-hidden="true"
              className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded-sm w-3"
            ></span>
          )}
        </Link>
        <Link
          href="/upload/"
          aria-label="Upload"
          aria-current={mobileTab === 'upload' ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            if (pathname.startsWith('/upload')) location.reload();
            else router.push('/upload');
            setMobileTab('upload');
            setMobileMenu(false);
          }}
          className={`${mobileTab === 'upload' ? 'text-sp-gray-700 dark:text-sp-gray-300' : 'text-sp-gray-500 dark:text-sp-gray-400'} flex-1 flex flex-col items-center`}
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faPlus}
            className={`block text-xl ${mobileTab === 'upload' && 'mt-1'}`}
          />
          {mobileTab === 'upload' && (
            <span
              aria-hidden="true"
              className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded-sm w-3"
            ></span>
          )}
        </Link>
        {user ? (
          <button
            aria-label={mobileMenu ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenu}
            onClick={() => {
              setMobileMenu((prev) => !prev);
              setMenuLevel('main');
            }}
            className={`${mobileTab === 'menu' ? 'text-sp-gray-700 dark:text-sp-gray-300' : 'text-sp-gray-500 dark:text-sp-gray-400'} flex-1 flex flex-col items-center`}
          >
            <div
              className={`w-7 h-7 relative inline-block align-top rounded-full ${mobileTab === 'menu' && 'mt-1'}`}
            >
              <Image
                {...generatePfpWithPreview(
                  user.pfp,
                  user.pfpPreviewHash,
                  user.pfpStorageVersion,
                  'small',
                )}
                fill
                alt=""
                className="rounded-full"
              />
              {notificationCount > 0 && (
                <div
                  aria-hidden="true"
                  className="absolute -right-0.5 -bottom-0.5 text-[10px] bg-sp-blue-400 text-white size-4 rounded-full flex justify-center items-center cursor-pointer"
                >
                  <span>{notificationLabel}</span>
                </div>
              )}
            </div>
            {mobileTab === 'menu' && (
              <span
                aria-hidden="true"
                className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded-sm w-3"
              ></span>
            )}
          </button>
        ) : user === null ? (
          <button
            aria-label={mobileMenu ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenu}
            onClick={() => {
              setMobileMenu((prev) => !prev);
              setMenuLevel('main');
            }}
            className={`${mobileTab === 'menu' ? 'text-sp-gray-700 dark:text-sp-gray-300' : 'text-sp-gray-500 dark:text-sp-gray-400'} flex-1 flex flex-col items-center`}
          >
            <FontAwesomeIcon
              aria-hidden="true"
              icon={faUser}
              className={`block text-lg ${mobileTab === 'find' && 'mt-1'}`}
            />
            {notificationCount > 0 && (
              <div
                aria-hidden="true"
                className="absolute -right-0.5 -bottom-0.5 text-[10px] bg-sp-blue-400 text-white size-4 rounded-full flex justify-center items-center cursor-pointer"
              >
                <span>{notificationLabel}</span>
              </div>
            )}
            {mobileTab === 'menu' && (
              <span
                aria-hidden="true"
                className="mt-1.5 border-b-4 border-b-sp-blue-600 rounded-sm w-3"
              ></span>
            )}
          </button>
        ) : (
          <div
            className={`${mobileTab === 'menu' ? 'text-sp-gray-700 dark:text-sp-gray-300' : 'text-sp-gray-500 dark:text-sp-gray-400'} flex-1 flex flex-col items-center`}
          >
            <div className="w-7 h-7 rounded-full animate-pulse bg-sp-gray-300 dark:bg-sp-gray-700 border border-sp-gray-200 dark:border-sp-gray-600"></div>
          </div>
        )}
      </nav>
    </>
  );
};

export default MobileNavigation;
