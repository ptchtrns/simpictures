'use client';

import Link from 'next/link';
import {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  Ref,
} from 'react';

export const Toolbar = ({
  children,
  className,
  gap = 2,
  'aria-label': ariaLabel = 'View options',
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
  'aria-label'?: string;
}) => {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const buttons = Array.from(
      e.currentTarget.querySelectorAll('button'),
    ) as HTMLElement[];
    const idx = buttons.indexOf(document.activeElement as HTMLElement);
    if (idx === -1) return;
    e.preventDefault();
    const next =
      e.key === 'ArrowRight'
        ? (idx + 1) % buttons.length
        : (idx - 1 + buttons.length) % buttons.length;
    buttons.forEach((b, i) => {
      b.tabIndex = i === next ? 0 : -1;
    });
    buttons[next]?.focus();
  };

  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      className={`flex shrink-0 items-center gap-${gap} px-2 ${className ?? ''}`}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
};

export const ToolbarButton = ({
  active,
  onClick,
  children,
  'aria-label': ariaLabel,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  'aria-label'?: string;
}) => (
  <button
    onClick={onClick}
    aria-pressed={active ?? false}
    aria-label={ariaLabel}
    tabIndex={active ? 0 : -1}
    className={`relative flex justify-start py-3 text-sm md:text-base ${active ? 'text-sp-blue-400' : 'text-sp-gray-500 dark:text-sp-gray-400'}`}
  >
    {children}
  </button>
);

export const Tabs = ({
  className,
  children,
  gap = 12,
  style,
  ref,
}: {
  className?: string;
  children: ReactNode;
  gap?: number;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
}) => {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const tabs = Array.from(
      e.currentTarget.querySelectorAll('[role="tab"]'),
    ) as HTMLElement[];
    const idx = tabs.indexOf(document.activeElement as HTMLElement);
    if (idx === -1) return;
    e.preventDefault();
    const next =
      e.key === 'ArrowRight'
        ? (idx + 1) % tabs.length
        : (idx - 1 + tabs.length) % tabs.length;
    tabs[next]?.focus();
    tabs[next]?.click();
  };

  return (
    <div
      role="tablist"
      className={`w-full px-2 flex gap-${gap} overflow-x-auto whitespace-nowrap ${className}`}
      style={{ ...style, WebkitOverflowScrolling: 'touch' }}
      ref={ref}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );
};

export const Tab = ({
  active,
  href,
  onClick,
  children,
  className,
  activeStyle = 'underline',
  'aria-label': ariaLabel,
  'aria-controls': ariaControls,
  id,
}: {
  active?: boolean;
  href?: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  className?: string;
  activeStyle?: 'underline' | 'color';
  'aria-label'?: string;
  'aria-controls'?: string;
  id?: string;
}) => {
  return (
    <>
      {href ? (
        <>
          <Link
            href={href}
            role="tab"
            aria-selected={active ?? false}
            aria-label={ariaLabel}
            aria-controls={ariaControls}
            id={id}
            tabIndex={active ? 0 : -1}
            className={`relative flex justify-start text-sm md:text-base ${active ? (activeStyle === 'color' ? 'text-sp-blue-400' : 'font-bold') : 'text-sp-gray-500 dark:text-sp-gray-400'} ${className}`}
          >
            {children}
            {active && activeStyle === 'underline' && (
              <div className="absolute bottom-0.5 left-0.5 right-0 h-1 bg-sp-blue-400 rounded-full"></div>
            )}
          </Link>
        </>
      ) : (
        <button
          onClick={(e: MouseEvent<HTMLButtonElement>) => {
            e.preventDefault();
            if (onClick) onClick(e);
          }}
          role="tab"
          aria-selected={active ?? false}
          aria-label={ariaLabel}
          aria-controls={ariaControls}
          id={id}
          tabIndex={active ? 0 : -1}
          className={`relative flex justify-start py-3 text-sm md:text-base ${active ? (activeStyle === 'color' ? 'text-sp-blue-400' : 'font-bold') : 'text-sp-gray-500 dark:text-sp-gray-400'} ${className}`}
        >
          {children}
          {active && activeStyle === 'underline' && (
            <div className="absolute bottom-0.5 left-0.5 right-0.5 h-1 bg-sp-blue-400 rounded-full"></div>
          )}
        </button>
      )}
    </>
  );
};
