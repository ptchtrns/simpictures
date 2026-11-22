'use client';

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { usePortalContainer } from './Modal';
import { cn } from '@/lib/utils/cn';

/*
 * A panel opened from a button, for content a menu cannot hold, e.g. form
 * fields. Looks like DropdownMenuContent. Non-modal by default so the page
 * keeps scrolling while it is open.
 */

export function Popover({
  modal = false,
  ...props
}: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" modal={modal} {...props} />;
}

export function PopoverTrigger(props: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

export function PopoverTitle(props: PopoverPrimitive.Title.Props) {
  return <PopoverPrimitive.Title data-slot="popover-title" {...props} />;
}

export function PopoverContent({
  align = 'end',
  alignOffset = 0,
  side = 'bottom',
  sideOffset = 8,
  collisionPadding = 8,
  // Stays on its side and scrolls when taller than the space there, instead
  // of moving beside or over the trigger.
  collisionAvoidance = {
    side: 'none',
    align: 'shift',
    fallbackAxisSide: 'none',
  },
  anchor,
  className,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    | 'align'
    | 'alignOffset'
    | 'side'
    | 'sideOffset'
    | 'collisionPadding'
    | 'collisionAvoidance'
    | 'anchor'
  >) {
  const container = usePortalContainer();

  return (
    <PopoverPrimitive.Portal container={container}>
      <PopoverPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        collisionAvoidance={collisionAvoidance}
        anchor={anchor}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            'max-h-(--available-height) max-w-(--available-width) overflow-y-auto rounded-xl border outline-hidden',
            'border-sp-gray-200 dark:border-sp-gray-600',
            'backdrop-blur-3xl bg-sp-gray-100/92 dark:bg-sp-gray-900/92',
            'drop-shadow-xl p-4 animate-fade-in-down',
            className,
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}
