'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/lib/utils/cn';

export const SidebarLink = ({
  href,
  isExternal,
  icon,
  text,
  className,
  exact,
  dot,
}: {
  href: string;
  isExternal?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
  /* Set for index-style links (e.g. '/moderation') so nested sibling routes
   * like '/moderation/screen' don't also match them via prefix. */
  exact?: boolean;
  /* Blue dot for pages with something waiting for the user, read out as the
   * given label. */
  dot?: string;
}) => {
  const pathname = usePathname();
  const isActive = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <>
      <Link
        href={href}
        {...(isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'w-full block px-3 py-2 relative rounded-xl text-left active:bg-sp-gray-200 dark:active:bg-sp-gray-500',
          isActive
            ? 'bg-sp-gray-200 dark:bg-sp-gray-500 text-black dark:text-white font-bold'
            : 'text-sp-gray-500 hover:text-sp-gray-700 dark:text-sp-gray-400 dark:hover:text-sp-gray-300',
          className,
        )}
      >
        <FontAwesomeIcon aria-hidden="true" icon={icon} className="text-sm" />{' '}
        <span className="absolute left-10">{text}</span>
        {dot && (
          <>
            <span
              aria-hidden="true"
              className="absolute right-3 top-1/2 -translate-y-1/2 size-2 rounded-full bg-sp-blue-500"
            />
            <span className="sr-only">, {dot}</span>
          </>
        )}
      </Link>
    </>
  );
};

export const SidebarButton = ({
  icon,
  text,
  className,
  onClick,
}: {
  icon: IconDefinition;
  text: string;
  className?: string;
  onClick?: () => void;
}) => {
  return (
    <>
      <button
        className={cn(
          'w-full block px-3 py-2 relative rounded-xl text-left active:bg-sp-gray-200 dark:active:bg-sp-gray-500 text-sp-gray-500 hover:text-sp-gray-700 dark:text-sp-gray-400 dark:hover:text-sp-gray-300',
          className,
        )}
        onClick={onClick}
      >
        <FontAwesomeIcon aria-hidden="true" icon={icon} className="text-sm" />{' '}
        <span className="absolute left-10">{text}</span>
      </button>
    </>
  );
};
