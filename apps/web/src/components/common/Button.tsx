'use client';

import { isValidElement, MouseEvent, ReactElement } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/lib/utils/cn';

const variantClasses: Record<
  | 'neutral'
  | 'blue'
  | 'white'
  | 'green'
  | 'red'
  | 'discord'
  | 'patreon'
  | 'google',
  string
> = {
  neutral: 'bg-sp-gray-600 text-sp-gray-200 hover:bg-sp-gray-500 rounded-xl', // base neutral style
  blue: `
    bg-sp-blue-400 text-white
    hover:bg-sp-blue-500
    active:bg-sp-blue-500
    has-[:disabled]:bg-sp-blue-300 cursor-default
    rounded-xl
  `,
  // For blue backgrounds, the same in both themes
  white: `
    bg-white text-sp-gray-700
    hover:bg-sp-gray-200
    active:bg-sp-gray-200
    has-[:disabled]:opacity-60
    rounded-xl
  `,
  green: `
    bg-sp-green-400 text-white
    hover:bg-sp-green-500
    active:bg-sp-green-500
    has-[:disabled]:bg-sp-green-300
    rounded-xl
  `,
  red: `
    bg-sp-red-400 text-white
    hover:bg-sp-red-500
    active:bg-sp-red-500
    has-[:disabled]:bg-sp-red-300
    rounded-xl
  `,
  discord: `
    bg-sp-discord-400 text-white
    hover:bg-sp-discord-500
    active:bg-sp-discord-500
    has-[:disabled]:bg-sp-discord-300
    rounded-xl
  `,
  patreon: `
    bg-sp-patreon-400 text-white
    hover:bg-sp-patreon-500
    active:bg-sp-patreon-500
    has-[:disabled]:bg-sp-patreon-300
    rounded-xl
  `,
  // The outline is an inset ring, so the height matches the other variants
  google: `
    bg-sp-google-fill text-sp-google-text
    ring-1 ring-inset ring-sp-google-stroke
    hover:bg-sp-google-fill-hover
    active:bg-sp-google-fill-hover
    dark:bg-sp-google-dark-fill dark:text-sp-google-dark-text dark:ring-0
    dark:hover:bg-sp-google-dark-fill-hover
    dark:active:bg-sp-google-dark-fill-hover
    has-[:disabled]:opacity-60
    rounded-xl
  `,
};

const sizeClasses: Record<'normal' | 'small', string> = {
  normal: 'py-1.75 text-base',
  small: 'py-0.5 text-sm',
};

export const Button = ({
  icon,
  onClick,
  href,
  text,
  className,
  variant = 'neutral',
  size = 'normal',
  disabled,
  submit,
  value,
  name,
  isExternal,
  nofollow,
}: {
  // Font Awesome icon, or an element for logos that must keep their colors
  icon: IconDefinition | ReactElement;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  href?: string;
  text: string;
  className?: string;
  variant?:
    | 'neutral'
    | 'blue'
    | 'white'
    | 'green'
    | 'red'
    | 'discord'
    | 'patreon'
    | 'google';
  size?: 'normal' | 'small';
  disabled?: boolean;
  submit?: boolean;
  value?: string;
  name?: string;
  isExternal?: boolean;
  // For external links added by users
  nofollow?: boolean;
}) => {
  const classes = cn(
    'inline-flex relative rounded-xl',
    variantClasses[variant],
    className,
  );
  const innerClasses = cn(
    'w-full pl-10 pr-4 py-2 text-left',
    sizeClasses[size],
  );
  return (
    <div className={classes}>
      {isValidElement(icon) ? (
        <span
          aria-hidden="true"
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none flex"
        >
          {icon}
        </span>
      ) : (
        <FontAwesomeIcon
          aria-hidden="true"
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs"
        />
      )}
      {href ? (
        <Link
          href={href}
          className={innerClasses}
          {...(isExternal
            ? {
                target: '_blank',
                rel: `noopener noreferrer${nofollow ? ' nofollow' : ''}`,
              }
            : {})}
        >
          {text}
        </Link>
      ) : (
        <button
          type={submit ? 'submit' : 'button'}
          onClick={onClick}
          disabled={disabled}
          name={name}
          className={innerClasses}
          value={value}
        >
          {text}
        </button>
      )}
    </div>
  );
};
