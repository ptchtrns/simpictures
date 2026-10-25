'use client';

import { ReactNode } from 'react';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { usePortalContainer } from './Modal';
import { cn } from '@/lib/utils/cn';

export function TooltipRoot({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

export function TooltipTrigger({
  delay = 0,
  ...props
}: TooltipPrimitive.Trigger.Props) {
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      delay={delay}
      {...props}
    />
  );
}

export function TooltipContent({
  className,
  side = 'top',
  sideOffset = 8,
  align = 'center',
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    'align' | 'alignOffset' | 'side' | 'sideOffset'
  >) {
  const container = usePortalContainer();

  return (
    <TooltipPrimitive.Portal container={container}>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            'font-sans relative w-fit max-w-xs px-4 py-1.5 rounded bg-sp-blue-400 text-white font-bold text-sm',
            'transition-opacity duration-300 data-starting-style:opacity-0 data-ending-style:opacity-0',
            className,
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow
            className={cn(
              'size-3 rotate-45 rounded-[2px] bg-sp-blue-400',
              'data-[side=top]:-bottom-1.5 data-[side=bottom]:-top-1.5',
              'data-[side=left]:-right-1.5 data-[side=right]:-left-1.5',
            )}
          />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

interface TooltipProps {
  content: string;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

const Tooltip = ({ content, children, position = 'top' }: TooltipProps) => {
  return (
    <TooltipRoot>
      <TooltipTrigger
        closeOnClick={false}
        render={<div className="inline-block" />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={position}>{content}</TooltipContent>
    </TooltipRoot>
  );
};

export default Tooltip;
