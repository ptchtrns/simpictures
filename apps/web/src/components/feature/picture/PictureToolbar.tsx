'use client';

import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faEllipsis } from '@fortawesome/free-solid-svg-icons';
import { useLayoutEffect, useRef, useState } from 'react';
import { RoundedButton } from '@/components/common/RoundedButton';
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from '@/components/common/Dropdown';
import useClickOutside from '@/lib/hooks/useClickOutside';

export type PictureToolbarItem = {
  key: string;
  icon: IconDefinition;
  label: string;
  onClick: () => void;
  active?: boolean;
};

// Matches the gap-4 (1rem) between items and the icon-only "More" button's
// own width (RoundedButton md, size-9.75), so the overflow calculation
// doesn't need to measure either of them.
const GAP_PX = 16;
const MORE_BUTTON_PX = 39;

// Override RoundedButton's grey hover/group-hover so an active button keeps its
// blue tint when pointed at.
const activeClasses =
  'text-sp-blue-500 dark:text-sp-blue-400 border-sp-blue-500 ' +
  'hover:text-sp-blue-500 dark:hover:text-sp-blue-400 ' +
  'group-hover:text-sp-blue-500 dark:group-hover:text-sp-blue-400';

const ToolbarButton = ({ item }: { item: PictureToolbarItem }) => (
  <div
    className="flex items-center cursor-pointer group gap-1 shrink-0"
    onClick={item.onClick}
  >
    <RoundedButton
      icon={item.icon}
      aria-label={item.label}
      className={item.active ? activeClasses : undefined}
    />
    <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm whitespace-nowrap">
      {item.label}
    </span>
  </div>
);

/**
 * Row of icon+label tool buttons that collapses items which no longer fit
 * into a "More" dropdown, rather than wrapping onto a second line.
 */
const PictureToolbar = ({ items }: { items: PictureToolbarItem[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(items.length);
  const [menuOpen, setMenuOpen] = useState(false);
  const moreButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setMenuOpen(false), [moreButtonRef, menuRef]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return;

    const recalc = () => {
      const available = container.offsetWidth;
      const itemEls = Array.from(measure.children) as HTMLElement[];

      let used = 0;
      let count = 0;
      for (let i = 0; i < itemEls.length; i++) {
        const width = itemEls[i].offsetWidth + (i > 0 ? GAP_PX : 0);
        const isLast = i === itemEls.length - 1;
        const budget = available - (isLast ? 0 : MORE_BUTTON_PX + GAP_PX);
        if (used + width > budget) break;
        used += width;
        count++;
      }
      setVisibleCount(count);
    };

    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(container);
    return () => observer.disconnect();
  }, [items]);

  const visible = items.slice(0, visibleCount);
  const overflow = items.slice(visibleCount);
  // Once everything fits back into the row there's nothing left to show in
  // the dropdown, so treat it as closed rather than syncing state to match.
  const menuVisible = menuOpen && overflow.length > 0;

  return (
    <div
      ref={containerRef}
      className="relative flex items-center gap-4 min-w-0 w-full"
    >
      {/* Off-screen copy used only to measure each item's natural width. */}
      <div
        ref={measureRef}
        aria-hidden
        className="absolute invisible flex items-center gap-4 pointer-events-none -z-10"
      >
        {items.map((item) => (
          <ToolbarButton key={item.key} item={item} />
        ))}
      </div>
      {visible.map((item) => (
        <ToolbarButton key={item.key} item={item} />
      ))}
      {overflow.length > 0 && (
        <div className="relative shrink-0">
          <RoundedButton
            ref={moreButtonRef}
            icon={faEllipsis}
            aria-label="More tools"
            aria-haspopup="menu"
            aria-expanded={menuVisible}
            onClick={() => setMenuOpen((prev) => !prev)}
          />
          <StyledDropwdownMenu
            showMenu={menuVisible}
            setShowMenu={setMenuOpen}
            ref={menuRef}
            triggerRef={moreButtonRef}
          >
            {overflow.map((item) => (
              <StyledDropdownMenuButtonOption
                key={item.key}
                showMenu={menuVisible}
                setShowMenu={setMenuOpen}
                icon={item.icon}
                text={item.label}
                onClick={item.onClick}
                active={item.active}
              />
            ))}
          </StyledDropwdownMenu>
        </div>
      )}
    </div>
  );
};

export default PictureToolbar;
