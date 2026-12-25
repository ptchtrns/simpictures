'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useContext, useEffect, useRef, useState } from 'react';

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
  faEllipsis,
  faNewspaper,
  faCircleQuestion,
  faHandHoldingHeart,
  faUser,
  faDatabase,
} from '@fortawesome/free-solid-svg-icons';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { usePathname, useRouter } from 'next/navigation';
import { ThemeContext } from '@/components/layout/ThemeWrapper';
import { NotificationContext } from '../feature/notifications/NotificationWrapper';
import { AuthContext } from './AuthWrapper';
import { sessionUserCanOpenModeration } from '@/lib/utils/authPredicates';
import { GlobalLoadingContext } from './GlobalLoadingWrapper';
import SimPicturesLogo from './Logo';
import {
  DropdownMenu,
  DropdownMenuButtonOption,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuLinkOption,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/common/Dropdown';
import SkeletonElement from '@/components/common/SkeletonElement';
import { cn } from '@/lib/utils/cn';
import { dataMenuLinks } from './dataMenuLinks';

const itemClasses =
  'flex-1 h-full flex flex-col items-center justify-center gap-1.5 text-xs leading-none focus-visible:ring-inset focus-visible:ring-offset-0';

const itemTextClasses = (active: boolean) =>
  active
    ? 'font-bold text-sp-gray-900 dark:text-sp-gray-200'
    : 'text-sp-gray-500 dark:text-sp-gray-400';

const themeOptions = [
  { value: null, icon: faCircleHalfStroke, text: 'System preference' },
  { value: 'light', icon: faLightbulb, text: 'Light' },
  { value: 'dark', icon: faMoon, text: 'Dark' },
] as const;

// Taller than on desktop, to be easy to tap
const menuItemClasses = 'py-3';

/*
This component contains bottom navigation menu displayed on mobile
 */

const MobileNavigation = () => {
  const router = useRouter();
  const [mobileMenu, setMobileMenu] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const [mobileTab, setMobileTab] = useState<
    'home' | 'find' | 'upload' | 'menu' | null
  >(null);
  // Level of the open menu, Data opens from main and Theme from More
  const [menuLevel, setMenuLevel] = useState<
    'main' | 'more' | 'theme' | 'data'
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
    if (mobileMenu) {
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
      <nav
        ref={navRef}
        aria-label="Mobile navigation"
        className="fixed md:hidden inset-x-0 bottom-0 z-20 rounded-t-xl pb-[env(safe-area-inset-bottom)] backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92 border-t border-sp-gray-200 dark:border-sp-gray-600"
      >
        <div className="flex h-16 max-w-lg mx-auto px-2">
          <Link
            href="/"
            aria-current={mobileTab === 'home' ? 'page' : undefined}
            onClick={() => {
              setMobileTab('home');
              setMobileMenu(false);
            }}
            className={cn(itemClasses, itemTextClasses(mobileTab === 'home'))}
          >
            <span className="h-7 flex items-center">
              <SimPicturesLogo height="26" width="26" />
            </span>
            <span>Home</span>
          </Link>
          <Link
            href="/find/members"
            aria-current={mobileTab === 'find' ? 'page' : undefined}
            onClick={() => {
              setMobileTab('find');
              setMobileMenu(false);
            }}
            className={cn(itemClasses, itemTextClasses(mobileTab === 'find'))}
          >
            <span className="h-7 flex items-center">
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faMagnifyingGlass}
                className="text-xl"
              />
            </span>
            <span>Find</span>
          </Link>
          <Link
            href="/upload/"
            aria-current={mobileTab === 'upload' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              if (pathname.startsWith('/upload')) location.reload();
              else router.push('/upload');
              setMobileTab('upload');
              setMobileMenu(false);
            }}
            className={cn(itemClasses, itemTextClasses(mobileTab === 'upload'))}
          >
            <span className="h-7 flex items-center">
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faPlus}
                className="text-xl"
              />
            </span>
            <span>Upload</span>
          </Link>
          {user === undefined ? (
            <div className={cn(itemClasses, itemTextClasses(false))}>
              <SkeletonElement className="size-6.5 my-px rounded-full" />
              <span>Menu</span>
            </div>
          ) : (
            <DropdownMenu
              open={mobileMenu}
              onOpenChange={(open) => {
                setMobileMenu(open);
                if (open) setMenuLevel('main');
              }}
            >
              <DropdownMenuTrigger
                className={cn(
                  itemClasses,
                  itemTextClasses(mobileTab === 'menu'),
                )}
              >
                <span className="relative h-7 flex items-center">
                  {user ? (
                    <span className="relative size-6.5">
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
                    </span>
                  ) : (
                    <FontAwesomeIcon
                      aria-hidden="true"
                      icon={faUser}
                      className="text-xl"
                    />
                  )}
                  {notificationCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-0.5 text-[10px] bg-sp-blue-400 text-white size-4 rounded-full flex justify-center items-center"
                    >
                      {notificationLabel}
                    </span>
                  )}
                </span>
                <span>Menu</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                anchor={navRef}
                side="top"
                align="center"
                sideOffset={12}
                collisionPadding={12}
                positionMethod="fixed"
                className="md:hidden w-[calc(100vw-1.5rem)] max-w-lg animate-fade-in-up!"
              >
                {menuLevel === 'main' && (
                  <>
                    {user ? (
                      <>
                        <DropdownMenuLinkItem
                          render={<Link href={'/member/' + user.username} />}
                          className="flex gap-3 items-center w-auto -mx-1.5 -mt-1.5 px-4.5 py-3 rounded-none text-inherit dark:text-inherit"
                        >
                          <div className="size-10 relative rounded-full shrink-0">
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
                          <div className="flex-1 min-w-0">
                            <span className="block font-bold">
                              {user.username}
                            </span>
                            <span className="block text-sp-gray-500 dark:text-sp-gray-400 text-sm truncate">
                              {user.quickBio}
                            </span>
                          </div>
                        </DropdownMenuLinkItem>
                        {/* Curves down at the ends, like the top of the mobile navigation */}
                        <DropdownMenuSeparator className="-mx-1.5 mt-0 -mb-0.5 h-2 rounded-t-xl" />
                        <DropdownMenuLinkItem
                          render={<Link href="/notifications" />}
                          className={menuItemClasses}
                        >
                          <FontAwesomeIcon
                            aria-hidden="true"
                            icon={faBell}
                            className="text-sm"
                          />{' '}
                          <span className="absolute left-10">
                            Notifications
                            {notificationCount > 0 && (
                              <span className="text-sp-blue-400">
                                &nbsp;{notificationLabel}
                              </span>
                            )}
                          </span>
                        </DropdownMenuLinkItem>
                        <DropdownMenuLinkOption
                          href="/settings/profile"
                          icon={faGear}
                          text="Settings"
                          className={menuItemClasses}
                        />
                        {sessionUserCanOpenModeration(user) && (
                          <DropdownMenuLinkOption
                            href="/moderation"
                            icon={faHammer}
                            text="Moderation"
                            className={menuItemClasses}
                          />
                        )}
                      </>
                    ) : (
                      <DropdownMenuLinkOption
                        href="/auth"
                        icon={faRightToBracket}
                        text="Log in"
                        className={menuItemClasses}
                      />
                    )}
                    <DropdownMenuButtonOption
                      onClick={() => setMenuLevel('data')}
                      closeOnClick={false}
                      icon={faDatabase}
                      text="Data"
                      submenu
                      className={menuItemClasses}
                    />
                    <DropdownMenuButtonOption
                      onClick={() => setMenuLevel('more')}
                      closeOnClick={false}
                      icon={faEllipsis}
                      text="More"
                      submenu
                      className={menuItemClasses}
                    />
                  </>
                )}
                {menuLevel !== 'main' && (
                  <DropdownMenuButtonOption
                    onClick={() =>
                      setMenuLevel(menuLevel === 'theme' ? 'more' : 'main')
                    }
                    closeOnClick={false}
                    icon={faChevronLeft}
                    text="Back"
                    className={menuItemClasses}
                  />
                )}
                {menuLevel === 'more' && (
                  <>
                    {user && (
                      <DropdownMenuButtonOption
                        onClick={() => setMenuLevel('theme')}
                        closeOnClick={false}
                        icon={faMoon}
                        text="Theme"
                        submenu
                        className={menuItemClasses}
                      />
                    )}
                    <DropdownMenuLinkOption
                      href="/blog"
                      icon={faNewspaper}
                      text="Blog"
                      className={menuItemClasses}
                    />
                    <DropdownMenuLinkOption
                      href="/docs"
                      icon={faCircleQuestion}
                      text="About"
                      className={menuItemClasses}
                    />
                    <DropdownMenuLinkOption
                      href="/support"
                      icon={faHandHoldingHeart}
                      text="Support"
                      className={menuItemClasses}
                    />
                    {user && (
                      <DropdownMenuButtonOption
                        onClick={signOutWrapper}
                        icon={faRightFromBracket}
                        text="Log out"
                        className={menuItemClasses}
                      />
                    )}
                  </>
                )}
                {menuLevel === 'data' &&
                  dataMenuLinks.map((link) => (
                    <DropdownMenuLinkOption
                      key={link.href}
                      {...link}
                      className={menuItemClasses}
                    />
                  ))}
                {menuLevel === 'theme' &&
                  themeOptions.map(({ value, icon, text }) => (
                    <DropdownMenuButtonOption
                      key={text}
                      onClick={() => setThemeState(value)}
                      closeOnClick={false}
                      icon={icon}
                      text={text}
                      active={themeState === value}
                      className={menuItemClasses}
                    />
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </nav>
    </>
  );
};

export default MobileNavigation;
