'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MouseEvent, useContext, useEffect, useRef, useState } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faRightFromBracket,
  faGear,
  faHammer,
  faRightToBracket,
  faBell,
  faMoon,
  faChevronLeft,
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
import useSignOut from '@/lib/hooks/useSignOut';
import SimPicturesLogo from './Logo';
import {
  DropdownMenu,
  DropdownMenuButtonOption,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuLinkOption,
  DropdownMenuTrigger,
} from '@/components/common/Dropdown';
import SkeletonElement from '@/components/common/SkeletonElement';
import { cn } from '@/lib/utils/cn';
import { dataMenuLinks } from './dataMenuLinks';
import { mobileTabs, type MobileTabId } from './mobileTabs';
import { themeOptions } from './themeOptions';
import UserMenuProfile from './UserMenuProfile';

const itemClasses =
  'flex-1 h-full flex flex-col items-center justify-center gap-1.5 text-xs leading-none focus-visible:ring-inset focus-visible:ring-offset-0';

const itemTextClasses = (active: boolean) =>
  active
    ? 'font-bold text-sp-gray-900 dark:text-sp-gray-200'
    : 'text-sp-gray-500 dark:text-sp-gray-400';

type MenuLevel = 'main' | 'more' | 'theme' | 'data';

const parentLevels: Record<Exclude<MenuLevel, 'main'>, MenuLevel> = {
  data: 'main',
  more: 'main',
  theme: 'more',
};

type MenuOption = { icon: IconDefinition; text: string } & (
  | { href: string }
  | { opens: MenuLevel }
  | { onClick: () => void; active?: boolean; closeOnClick?: boolean }
);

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
  const [mobileTab, setMobileTab] = useState<MobileTabId | 'menu' | null>(null);
  const [menuLevel, setMenuLevel] = useState<MenuLevel>('main');
  const { notificationCount, notificationLabel } =
    useContext(NotificationContext);
  const { themeState, setThemeState, expandHeaderHeight } =
    useContext(ThemeContext);
  const { user } = useContext(AuthContext);
  const signOut = useSignOut();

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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileTab(
      mobileMenu
        ? 'menu'
        : (mobileTabs.find((tab) => tab.isActive(pathname))?.id ?? null),
    );
  }, [pathname, mobileMenu, setMobileTab]);

  function handleTabClick(e: MouseEvent<HTMLAnchorElement>, id: MobileTabId) {
    if (id === 'upload') {
      e.preventDefault();
      if (pathname.startsWith('/upload')) location.reload();
      else router.push('/upload');
    }
    setMobileTab(id);
    setMobileMenu(false);
  }

  const menuOptions: Record<MenuLevel, MenuOption[]> = {
    main: [
      ...(user
        ? [{ href: '/settings/profile', icon: faGear, text: 'Settings' }]
        : [{ href: '/auth', icon: faRightToBracket, text: 'Log in' }]),
      ...(user && sessionUserCanOpenModeration(user)
        ? [{ href: '/moderation', icon: faHammer, text: 'Moderation' }]
        : []),
      { opens: 'data', icon: faDatabase, text: 'Data' },
      { opens: 'more', icon: faEllipsis, text: 'More' },
    ],
    more: [
      ...(user
        ? [{ opens: 'theme' as const, icon: faMoon, text: 'Theme' }]
        : []),
      { href: '/blog', icon: faNewspaper, text: 'Blog' },
      { href: '/docs', icon: faCircleQuestion, text: 'About' },
      { href: '/support', icon: faHandHoldingHeart, text: 'Support' },
      ...(user
        ? [
            {
              onClick: signOut,
              icon: faRightFromBracket,
              text: 'Log out',
            },
          ]
        : []),
    ],
    data: dataMenuLinks,
    theme: themeOptions.map(({ value, icon, text }) => ({
      onClick: () => setThemeState(value),
      closeOnClick: false,
      active: themeState === value,
      icon,
      text,
    })),
  };

  function renderMenuOption(option: MenuOption) {
    if ('href' in option) {
      return (
        <DropdownMenuLinkOption
          key={option.text}
          {...option}
          className={menuItemClasses}
        />
      );
    }

    if ('opens' in option) {
      return (
        <DropdownMenuButtonOption
          key={option.text}
          onClick={() => setMenuLevel(option.opens)}
          closeOnClick={false}
          icon={option.icon}
          text={option.text}
          submenu
          className={menuItemClasses}
        />
      );
    }

    return (
      <DropdownMenuButtonOption
        key={option.text}
        {...option}
        className={menuItemClasses}
      />
    );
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
          {mobileTabs.map(({ id, href, icon, text }) => (
            <Link
              key={id}
              href={href}
              aria-current={mobileTab === id ? 'page' : undefined}
              onClick={(e) => handleTabClick(e, id)}
              className={cn(itemClasses, itemTextClasses(mobileTab === id))}
            >
              <span className="h-7 flex items-center">
                {icon ? (
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={icon}
                    className="text-xl"
                  />
                ) : (
                  <SimPicturesLogo height="26" width="26" />
                )}
              </span>
              <span>{text}</span>
            </Link>
          ))}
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
                {menuLevel === 'main' && user && (
                  <>
                    <UserMenuProfile user={user} />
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
                  </>
                )}
                {menuLevel !== 'main' && (
                  <DropdownMenuButtonOption
                    onClick={() => setMenuLevel(parentLevels[menuLevel])}
                    closeOnClick={false}
                    icon={faChevronLeft}
                    text="Back"
                    className={menuItemClasses}
                  />
                )}
                {menuOptions[menuLevel].map(renderMenuOption)}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </nav>
    </>
  );
};

export default MobileNavigation;
