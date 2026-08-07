'use client';

import { faEnvelope, faLink } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { ReactNode } from 'react';

export const ThemedLink = ({
  children,
  href,
  className,
  isExternal,
  withIcon,
  tabIndex,
  onClick,
  ariaLabel,
}: {
  children: ReactNode;
  href: string;
  className?: string;
  isExternal?: boolean;
  withIcon?: boolean;
  tabIndex?: number;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  ariaLabel?: string;
}) => {
  return (
    <>
      <Link
        className={`text-sp-blue-600 hover:text-sp-blue-500 ${className}`}
        href={href}
        tabIndex={tabIndex}
        onClick={onClick}
        aria-label={ariaLabel}
        {...(isExternal
          ? { target: '_blank', rel: 'noopener noreferrer' }
          : {})}
      >
        {children}
        {withIcon && (
          <>
            &nbsp;
            <FontAwesomeIcon
              aria-hidden="true"
              icon={href.startsWith('mailto:') ? faEnvelope : faLink}
              className=""
            />
          </>
        )}
      </Link>
    </>
  );
};
