'use client';

import { Combobox as ComboboxPrimitive } from '@base-ui/react/combobox';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { usePortalContainer } from './Modal';
import { cn } from '@/lib/utils/cn';

const Combobox = ComboboxPrimitive.Root;

function ComboboxValue({ ...props }: ComboboxPrimitive.Value.Props) {
  return <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />;
}

// The input group is the visible control; the popup attaches to its bottom
// (or top, when flipped) edge, so that edge loses its rounding while open.
function ComboboxInputGroup({
  className,
  ...props
}: ComboboxPrimitive.InputGroup.Props) {
  return (
    <ComboboxPrimitive.InputGroup
      data-slot="combobox-input-group"
      className={cn(
        'relative flex flex-wrap items-center gap-0.5 pl-10 pr-3 py-1.75 w-full rounded-xl border cursor-text',
        'bg-sp-gray-100 dark:bg-sp-gray-800 dark:text-sp-gray-200',
        'border-sp-gray-200 dark:border-sp-gray-600',
        'focus-within:border-sp-gray-300 dark:focus-within:border-sp-gray-400',
        'focus-within:ring-2 focus-within:ring-sp-blue-400 focus-within:ring-offset-2 focus-within:ring-offset-sp-gray-100 dark:focus-within:ring-offset-sp-gray-900',
        'data-popup-open:data-[popup-side=bottom]:rounded-b-none data-popup-open:data-[popup-side=top]:rounded-t-none',
        'data-disabled:opacity-50 data-disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  );
}

function ComboboxInput({ className, ...props }: ComboboxPrimitive.Input.Props) {
  return (
    <ComboboxPrimitive.Input
      data-slot="combobox-input"
      className={cn(
        'h-6 w-0 min-w-8 flex-1 bg-transparent outline-hidden placeholder:text-sp-gray-400',
        'focus-visible:ring-0 focus-visible:ring-offset-0',
        className,
      )}
      {...props}
    />
  );
}

function ComboboxClear({ className, ...props }: ComboboxPrimitive.Clear.Props) {
  return (
    <ComboboxPrimitive.Clear
      data-slot="combobox-clear"
      aria-label="Clear selection"
      className={cn(
        'absolute right-4 top-1/2 -translate-y-1/2 text-sp-gray-500 dark:text-sp-gray-400',
        className,
      )}
      {...props}
    >
      <FontAwesomeIcon aria-hidden="true" icon={faXmark} />
    </ComboboxPrimitive.Clear>
  );
}

function ComboboxContent({
  className,
  side = 'bottom',
  sideOffset = 0,
  align = 'start',
  alignOffset = 0,
  anchor,
  positionMethod,
  ...props
}: ComboboxPrimitive.Popup.Props &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    | 'side'
    | 'align'
    | 'sideOffset'
    | 'alignOffset'
    | 'anchor'
    | 'positionMethod'
  >) {
  const container = usePortalContainer();

  return (
    <ComboboxPrimitive.Portal container={container}>
      <ComboboxPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        positionMethod={positionMethod}
        className="isolate z-50"
      >
        <ComboboxPrimitive.Popup
          data-slot="combobox-content"
          className={cn(
            'w-(--anchor-width) max-w-(--available-width) overflow-hidden rounded-xl border',
            'bg-white dark:bg-sp-gray-800 dark:text-sp-gray-200',
            'border-sp-gray-300 dark:border-sp-gray-400',
            'data-[side=bottom]:rounded-t-none data-[side=bottom]:border-t-0',
            'data-[side=top]:rounded-b-none data-[side=top]:border-b-0',
            className,
          )}
          {...props}
        />
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

function ComboboxList({ className, ...props }: ComboboxPrimitive.List.Props) {
  return (
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        'max-h-[min(300px,var(--available-height))] overflow-y-auto overscroll-contain',
        className,
      )}
      {...props}
    />
  );
}

function ComboboxItem({ className, ...props }: ComboboxPrimitive.Item.Props) {
  return (
    <ComboboxPrimitive.Item
      data-slot="combobox-item"
      className={cn(
        'px-4 py-2 rounded-xl whitespace-normal wrap-break-word cursor-default select-none outline-hidden',
        'data-highlighted:bg-sp-gray-200 dark:data-highlighted:bg-sp-gray-500',
        'data-disabled:pointer-events-none data-disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

// Groups are divided by a line, their items indented under the label.
function ComboboxGroup({ className, ...props }: ComboboxPrimitive.Group.Props) {
  return (
    <ComboboxPrimitive.Group
      data-slot="combobox-group"
      className={cn(
        'pb-1 not-first:border-t border-sp-gray-200 dark:border-sp-gray-500',
        '[&_[data-slot=combobox-item]]:py-1.5 [&_[data-slot=combobox-item]]:pl-8',
        className,
      )}
      {...props}
    />
  );
}

// Sticks to the top of the list, so the group of the items in view shows.
function ComboboxLabel({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) {
  return (
    <ComboboxPrimitive.GroupLabel
      data-slot="combobox-label"
      className={cn(
        'sticky top-0 z-10 px-4 pt-3 pb-1.5 font-semibold',
        'bg-white text-sp-gray-900 dark:bg-sp-gray-800 dark:text-white',
        className,
      )}
      {...props}
    />
  );
}

const ComboboxCollection = ComboboxPrimitive.Collection;

function ComboboxEmpty({ className, ...props }: ComboboxPrimitive.Empty.Props) {
  return (
    <ComboboxPrimitive.Empty
      data-slot="combobox-empty"
      className={cn(
        'empty:p-0 px-4 py-2 text-center text-sp-gray-500 dark:text-sp-gray-400',
        className,
      )}
      {...props}
    />
  );
}

function ComboboxStatus({
  className,
  ...props
}: ComboboxPrimitive.Status.Props) {
  return (
    <ComboboxPrimitive.Status
      data-slot="combobox-status"
      className={cn(
        'empty:p-0 px-4 py-2 text-center text-sp-gray-500 dark:text-sp-gray-400',
        className,
      )}
      {...props}
    />
  );
}

function ComboboxChips({ className, ...props }: ComboboxPrimitive.Chips.Props) {
  return (
    <ComboboxPrimitive.Chips
      data-slot="combobox-chips"
      className={cn('flex flex-1 flex-wrap items-center gap-0.5', className)}
      {...props}
    />
  );
}

function ComboboxChip({
  className,
  children,
  removeLabel,
  ...props
}: ComboboxPrimitive.Chip.Props & { removeLabel?: string }) {
  return (
    <ComboboxPrimitive.Chip
      data-slot="combobox-chip"
      className={cn(
        'flex items-center gap-1.5 pl-3 pr-2 rounded-full border-2 text-sm outline-hidden',
        'bg-sp-blue-400 border-sp-blue-500',
        'focus-visible:ring-2 focus-visible:ring-sp-blue-400',
        className,
      )}
      {...props}
    >
      {children}
      <ComboboxPrimitive.ChipRemove
        data-slot="combobox-chip-remove"
        aria-label={removeLabel}
        className="flex items-center opacity-70 hover:opacity-100"
      >
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faXmark}
          className="text-xs"
        />
      </ComboboxPrimitive.ChipRemove>
    </ComboboxPrimitive.Chip>
  );
}

export {
  Combobox,
  ComboboxValue,
  ComboboxInputGroup,
  ComboboxInput,
  ComboboxClear,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxStatus,
  ComboboxChips,
  ComboboxChip,
};
