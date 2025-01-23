"use client";

import Link from "next/link";
import { CSSProperties, MouseEvent, ReactNode, Ref } from "react";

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
  return (
    <div
      className={`w-full flex gap-${gap} ${className}`}
      style={style}
      ref={ref}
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
}: {
  active?: boolean;
  href?: string;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) => {
  return (
    <>
      {href ? (
        <>
          <Link
            href={href}
            className={`relative flex justify-center py-3 min-w-12 ${active ? "font-bold" : "text-color-secondary"}`}
          >
            {children}
            {active && (
              <div className="absolute bottom-0 w-12 h-1 bg-bmain left-1/2 -translate-x-1/2 rounded-full"></div>
            )}
          </Link>
        </>
      ) : (
        <button
          onClick={(e: MouseEvent<HTMLButtonElement>) => {
            e.preventDefault();
            if (onClick) onClick(e);
          }}
          className={`relative flex justify-center py-3 min-w-12 ${active ? "font-bold" : "text-color-secondary"}`}
        >
          {children}
          {active && (
            <div className="absolute bottom-0 w-12 h-1 bg-bmain left-1/2 -translate-x-1/2 rounded-full"></div>
          )}
        </button>
      )}
    </>
  );
};

export const TabFiller = () => {
  return <div className="flex-grow"></div>;
};
