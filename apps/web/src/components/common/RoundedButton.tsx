'use client';

import { ButtonHTMLAttributes, MouseEvent, Ref } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/lib/utils/cn';

export type RoundedButtonSize = 'sm' | 'md' | 'lg';

const sizeClasses: Record<RoundedButtonSize, string> = {
  sm: 'size-8',
  md: 'size-9.75',
  lg: 'size-11',
};

const iconSizeClasses: Record<RoundedButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-lg',
};

const baseClasses =
  'rounded-full relative align-top outline-hidden border focus-visible:ring-3 ' +
  'text-sp-gray-500 dark:text-sp-gray-400 ' +
  'hover:text-sp-gray-900 dark:hover:text-sp-gray-300 ' +
  'group-hover:text-sp-gray-900 dark:group-hover:text-sp-gray-300 ' +
  'border-sp-gray-200 dark:border-sp-gray-600 ' +
  'active:border-sp-gray-300 dark:active:border-sp-gray-400';

const contrastClasses =
  'bg-white hover:bg-white dark:bg-sp-gray-700 dark:hover:bg-sp-gray-700';

const normalClasses =
  'bg-sp-gray-100 hover:bg-sp-gray-100 dark:bg-sp-gray-800 dark:hover:bg-sp-gray-800';

export const RoundedButtonLink = ({
  href,
  icon,
  size = 'md',
  className,
  contrast,
  isExternal,
  onClick,
  'aria-label': ariaLabel,
}: {
  href: string;
  icon: IconDefinition;
  size?: RoundedButtonSize;
  className?: string;
  contrast?: boolean;
  isExternal?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  'aria-label'?: string;
}) => {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn(
        baseClasses,
        sizeClasses[size],
        contrast ? contrastClasses : normalClasses,
        className,
      )}
      onClick={onClick}
      {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <FontAwesomeIcon
        aria-hidden="true"
        icon={icon}
        className={cn(
          iconSizeClasses[size],
          'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
        )}
      />
    </Link>
  );
};

export const RoundedButtonDiv = ({
  icon,
  size = 'md',
  className,
  contrast,
}: {
  icon: IconDefinition;
  size?: RoundedButtonSize;
  className?: string;
  contrast?: boolean;
}) => {
  return (
    <div
      className={cn(
        baseClasses,
        sizeClasses[size],
        contrast ? contrastClasses : normalClasses,
        className,
      )}
    >
      <FontAwesomeIcon
        aria-hidden="true"
        icon={icon}
        className={cn(
          iconSizeClasses[size],
          'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
        )}
      />
    </div>
  );
};

export const RoundedButton = ({
  icon,
  size = 'md',
  className,
  submit,
  contrast,
  disabled,
  ref,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
  icon: IconDefinition;
  size?: RoundedButtonSize;
  submit?: boolean;
  contrast?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) => {
  return (
    <button
      // Rest props let menu and tooltip triggers wire up their handlers
      {...rest}
      ref={ref}
      type={submit ? 'submit' : 'button'}
      disabled={disabled}
      className={cn(
        baseClasses,
        sizeClasses[size],
        contrast ? contrastClasses : normalClasses,
        disabled && 'opacity-50 cursor-not-allowed',
        className,
      )}
    >
      <FontAwesomeIcon
        aria-hidden="true"
        icon={icon}
        className={cn(
          iconSizeClasses[size],
          'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2',
        )}
      />
    </button>
  );
};
