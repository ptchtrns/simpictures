'use client';

import {
  Dispatch,
  KeyboardEvent,
  MouseEvent,
  MutableRefObject,
  ReactNode,
  Ref,
  RefObject,
  SetStateAction,
  useEffect,
  useRef,
} from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faArrowUpRightFromSquare } from '@fortawesome/free-solid-svg-icons';
import BlockElement from './BlockElement';
import { cn } from '@/lib/utils/cn';

export const StyledDropwdownMenu = ({
  children,
  showMenu,
  setShowMenu,
  ref,
  triggerRef,
  id,
  align = 'right',
}: {
  children: ReactNode;
  showMenu: boolean;
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  ref: Ref<HTMLDivElement>;
  triggerRef?: RefObject<HTMLElement | null>;
  id?: string;
  /** Edge of the trigger the menu lines up with. */
  align?: 'left' | 'right';
}) => {
  const innerRef = useRef<HTMLDivElement | null>(null);

  const mergedRef = (node: HTMLDivElement | null) => {
    innerRef.current = node;
    if (!ref) return;
    if (typeof ref === 'function') {
      ref(node);
    } else {
      (ref as MutableRefObject<HTMLDivElement | null>).current = node;
    }
  };

  useEffect(() => {
    if (showMenu) {
      const first =
        innerRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
      first?.focus();
    }
  }, [showMenu]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    );
    const idx = items.indexOf(document.activeElement as HTMLElement);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        items[(idx + 1) % items.length]?.focus();
        break;
      case 'ArrowUp':
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
        break;
      case 'Home':
        e.preventDefault();
        items[0]?.focus();
        break;
      case 'End':
        e.preventDefault();
        items[items.length - 1]?.focus();
        break;
      case 'Escape':
        e.preventDefault();
        setShowMenu(false);
        triggerRef?.current?.focus();
        break;
    }
  };

  return (
    <BlockElement
      ref={mergedRef}
      {...(id && { id })}
      role="menu"
      onKeyDown={handleKeyDown}
      bgVariant="glass"
      className={cn(
        'drop-shadow-xl absolute top-[calc(100%+0.5rem)] w-64 overflow-hidden p-1.5 z-20',
        align === 'left' ? 'left-0' : 'right-0',
        showMenu ? 'animate-fade-in-down' : 'hidden',
      )}
    >
      {children}
    </BlockElement>
  );
};

export const StyledDropdownMenuLinkOption = ({
  showMenu,
  setShowMenu,
  href,
  external,
  icon,
  text,
  className,
  download,
  onClick,
}: {
  showMenu: boolean;
  setShowMenu: Dispatch<SetStateAction<boolean>>;
  href: string;
  external?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
  download?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) => {
  return (
    <>
      <Link
        role="menuitem"
        tabIndex={-1}
        onClick={(e) => {
          setShowMenu(!showMenu);
          if (onClick) onClick(e);
        }}
        href={href}
        {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
        className={
          'w-full block px-3 py-2 relative active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-sp-gray-500 dark:text-sp-gray-400 text-left ' +
          className
        }
        download={download}
      >
        <FontAwesomeIcon aria-hidden="true" icon={icon} className="text-sm" />{' '}
        <span className="absolute left-10">{text}</span>
        {external && (
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faArrowUpRightFromSquare}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
          />
        )}
      </Link>
    </>
  );
};

export const StyledDropdownMenuButtonOption = ({
  showMenu,
  setShowMenu,
  onClick,
  icon,
  text,
  className,
  active,
}: {
  showMenu: boolean;
  setShowMenu?: Dispatch<SetStateAction<boolean>>;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  icon: IconDefinition;
  text: string;
  className?: string;
  /** Highlights the option blue, e.g. for a toggle that's currently on. */
  active?: boolean;
}) => {
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      onClick={(e) => {
        if (setShowMenu) setShowMenu(!showMenu);
        if (onClick) onClick(e);
      }}
      className={cn(
        'w-full block px-3 py-2 relative active:bg-sp-gray-200 dark:active:bg-sp-gray-500 rounded-xl text-left',
        active
          ? 'text-sp-blue-500 dark:text-sp-blue-400'
          : 'text-sp-gray-500 dark:text-sp-gray-400',
        className,
      )}
    >
      <FontAwesomeIcon aria-hidden="true" icon={icon} className="text-sm" />{' '}
      <span className="absolute left-10">{text}</span>
    </button>
  );
};
