'use client';

import {
  ReactNode,
  useState,
  useRef,
  useCallback,
  useLayoutEffect,
  useId,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils/cn';

interface TooltipProps {
  content: string;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

const Tooltip = ({ content, children, position = 'top' }: TooltipProps) => {
  const [visible, setVisible] = useState(false);
  const tooltipId = useId();
  const coordsRef = useRef({ top: 0, left: 0 });
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  // Modal <dialog> sits in the browser's top layer, above a body portal.
  // Portal into it when present so the tooltip isn't hidden behind the modal.
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);

  const setWrapperRef = useCallback((node: HTMLDivElement | null) => {
    wrapperRef.current = node;
    if (node) setPortalTarget(node.closest('dialog') ?? document.body);
  }, []);

  useLayoutEffect(() => {
    if (wrapperRef.current && tooltipRef.current) {
      const wrapperRect = wrapperRef.current.getBoundingClientRect();
      const tooltipRect = tooltipRef.current.getBoundingClientRect();

      let top = 0,
        left = 0;

      switch (position) {
        case 'top':
          top = wrapperRect.top - tooltipRect.height - 8;
          left =
            wrapperRect.left + wrapperRect.width / 2 - tooltipRect.width / 2;
          break;
        case 'bottom':
          top = wrapperRect.bottom + 8;
          left =
            wrapperRect.left + wrapperRect.width / 2 - tooltipRect.width / 2;
          break;
        case 'left':
          top =
            wrapperRect.top + wrapperRect.height / 2 - tooltipRect.height / 2;
          left = wrapperRect.left - tooltipRect.width - 8;
          break;
        case 'right':
          top =
            wrapperRect.top + wrapperRect.height / 2 - tooltipRect.height / 2;
          left = wrapperRect.right + 8;
          break;
      }
      coordsRef.current = { top, left };
      if (tooltipRef.current) {
        tooltipRef.current.style.top = `${top}px`;
        tooltipRef.current.style.left = `${left}px`;
      }
    }
  }, [visible, position]);

  const arrowClasses = {
    top: 'border-l-8 border-r-8 border-t-0 border-b-8 border-b-sp-blue-400 left-1/2 -translate-x-1/2 top-full',
    bottom:
      'border-l-8 border-r-8 border-t-8 border-b-0 border-t-sp-blue-400 left-1/2 -translate-x-1/2 bottom-full',
    left: 'border-t-8 border-b-8 border-l-0 border-r-8 border-r-sp-blue-400 top-1/2 -translate-y-1/2 left-full',
    right:
      'border-t-8 border-b-8 border-l-8 border-r-0 border-l-sp-blue-400 top-1/2 -translate-y-1/2 right-full',
  };

  return (
    <>
      <div
        ref={setWrapperRef}
        className={`inline-block`}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        aria-describedby={tooltipId}
      >
        {children}
      </div>

      {portalTarget &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            ref={tooltipRef}
            aria-hidden={!visible}
            className={cn(
              'font-sans fixed z-50 px-4 py-1.5 rounded bg-sp-blue-400 text-white font-bold text-sm max-w-xs pointer-events-none transition-opacity duration-300',
              visible ? 'opacity-100' : 'opacity-0',
            )}
          >
            {content}
            <div
              className={`absolute w-0 h-0 border-transparent rotate-180 ${arrowClasses[position]}`}
            />
          </div>,
          portalTarget,
        )}
    </>
  );
};

export default Tooltip;
