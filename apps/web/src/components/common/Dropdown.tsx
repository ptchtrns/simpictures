'use client';

import { MouseEvent } from 'react';
import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowUpRightFromSquare,
  faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import { usePortalContainer } from './Modal';
import { cn } from '@/lib/utils/cn';

// Non-modal by default so the page keeps scrolling while a menu is open.
export function DropdownMenu({
  modal = false,
  ...props
}: MenuPrimitive.Root.Props) {
  return (
    <MenuPrimitive.Root data-slot="dropdown-menu" modal={modal} {...props} />
  );
}

export function DropdownMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

export function DropdownMenuContent({
  align = 'end',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 8,
  positionMethod,
  anchor,
  collisionPadding,
  className,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<
    MenuPrimitive.Positioner.Props,
    | 'align'
    | 'alignOffset'
    | 'side'
    | 'sideOffset'
    | 'positionMethod'
    | 'anchor'
    | 'collisionPadding'
  >) {
  const container = usePortalContainer();

  return (
    <MenuPrimitive.Portal container={container}>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        positionMethod={positionMethod}
        anchor={anchor}
        collisionPadding={collisionPadding}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn(
            'max-h-(--available-height) overflow-y-auto rounded-xl border outline-hidden',
            'border-sp-gray-200 dark:border-sp-gray-600',
            'backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92',
            'drop-shadow-xl w-64 p-1.5 animate-fade-in-down',
            className,
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

const itemClassName =
  'w-full block px-3 py-2 relative rounded-xl text-left outline-hidden cursor-pointer select-none ' +
  'text-sp-gray-500 dark:text-sp-gray-400 ' +
  'active:bg-sp-gray-200 dark:active:bg-sp-gray-500 ' +
  'data-disabled:pointer-events-none data-disabled:opacity-50';

export function DropdownMenuItem({
  className,
  ...props
}: MenuPrimitive.Item.Props) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(itemClassName, className)}
      {...props}
    />
  );
}

export function DropdownMenuLinkItem({
  className,
  closeOnClick = true,
  ...props
}: MenuPrimitive.LinkItem.Props) {
  return (
    <MenuPrimitive.LinkItem
      data-slot="dropdown-menu-link-item"
      className={cn(itemClassName, className)}
      closeOnClick={closeOnClick}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn(
        'my-1.5 border-t border-sp-gray-200 dark:border-sp-gray-600',
        className,
      )}
      {...props}
    />
  );
}

export const DropdownMenuLinkOption = ({
  href,
  external,
  icon,
  text,
  className,
  download,
  onClick,
}: {
  href: string;
  external?: boolean;
  icon: IconDefinition;
  text: string;
  className?: string;
  download?: boolean;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) => {
  return (
    <DropdownMenuLinkItem
      render={
        <Link
          href={href}
          {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
          download={download}
          onClick={onClick}
        />
      }
      className={className}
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
    </DropdownMenuLinkItem>
  );
};

export const DropdownMenuButtonOption = ({
  onClick,
  icon,
  text,
  className,
  active,
  closeOnClick = true,
  submenu,
}: {
  onClick?: () => void;
  icon: IconDefinition;
  text: string;
  className?: string;
  /** Highlights the option blue, e.g. for a toggle that's currently on. */
  active?: boolean;
  /** Keep the menu open, e.g. when the option swaps the menu's contents. */
  closeOnClick?: boolean;
  /** Shows an arrow for an option that opens more options. */
  submenu?: boolean;
}) => {
  return (
    <DropdownMenuItem
      onClick={onClick}
      closeOnClick={closeOnClick}
      className={cn(
        active && 'text-sp-blue-500 dark:text-sp-blue-400',
        className,
      )}
    >
      <FontAwesomeIcon aria-hidden="true" icon={icon} className="text-sm" />{' '}
      <span className="absolute left-10">{text}</span>
      {submenu && (
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faChevronRight}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs"
        />
      )}
    </DropdownMenuItem>
  );
};
