'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';

export function StyledVerticalMenuButtonLink({
  href,
  isExternal,
  icon,
  text,
  className,
}: {
  href: string;
  isExternal?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <>
      <Link
        href={href}
        {...(isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
        aria-current={pathname === href ? 'page' : undefined}
        className={
          `w-full block py-3 relative ${
            pathname === href
              ? 'text-black dark:text-white font-bold'
              : 'text-sp-gray-500 hover:text-sp-gray-700 dark:text-sp-gray-400 dark:hover:text-sp-gray-300'
          } text-left ` + className
        }
      >
        <FontAwesomeIcon aria-hidden="true" icon={icon} />{' '}
        <span className="absolute left-8">{text}</span>
      </Link>
    </>
  );
}

export function StyledVerticalMenuButton({
  icon,
  text,
  className,
  onClick,
}: {
  icon: IconDefinition;
  text: string;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <>
      <button
        className={
          'w-full block py-3 relative text-sp-gray-500 hover:text-sp-gray-700 dark:text-sp-gray-400 dark:hover:text-sp-gray-300 text-left ' +
          className
        }
        onClick={onClick}
      >
        <FontAwesomeIcon aria-hidden="true" icon={icon} />{' '}
        <span className="absolute left-8">{text}</span>
      </button>
    </>
  );
}
