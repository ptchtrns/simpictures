'use client';

import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode, useEffect, useState } from 'react';
import { cn } from '@/lib/utils/cn';
import { usePathname } from 'next/navigation';

const SidebarMenu = ({
  children,
  ariaLabel,
}: {
  children: ReactNode;
  ariaLabel: string;
}) => {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const path = usePathname();

  useEffect(() => {
    // Function to check the window width and update scrollWidth
    const updateScrollWidth = () => {
      if (window.innerWidth < 1024) {
        // Tailwind's 'lg' breakpoint is 1024px
        setMenuOpen(false);
      } else {
        setMenuOpen(true);
      }
    };

    // Run on mount and when window is resized
    updateScrollWidth();
    window.addEventListener('resize', updateScrollWidth);

    // Cleanup the event listener on unmount
    return () => window.removeEventListener('resize', updateScrollWidth);
  }, [path]);

  return (
    <div className="lg:w-64 shrink-0 lg:pr-6 lg:sticky lg:top-20 lg:self-start">
      <button
        className="w-full block px-3 py-2 mb-1 relative rounded-xl text-left active:bg-sp-gray-200 dark:active:bg-sp-gray-500 text-sp-gray-500 hover:text-sp-gray-700 dark:text-sp-gray-400 dark:hover:text-sp-gray-300"
        aria-expanded={menuOpen}
        aria-controls="sidebar-menu"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <FontAwesomeIcon
          aria-hidden="true"
          icon={menuOpen ? faChevronUp : faChevronDown}
          className="text-sm"
        />{' '}
        <span className="absolute left-10">Menu</span>
      </button>
      <aside
        id="sidebar-menu"
        aria-label={ariaLabel}
        className={cn(
          menuOpen ? 'block' : 'hidden',
          'pb-6 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto',
        )}
      >
        {children}
      </aside>
    </div>
  );
};

export default SidebarMenu;
