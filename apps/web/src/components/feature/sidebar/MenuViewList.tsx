'use client';

import { faBars } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode, useEffect, useState } from 'react';

const MenuViewList = ({
  children,
  currentPage,
  ariaLabel,
}: {
  children: ReactNode;
  currentPage: string;
  ariaLabel: string;
}) => {
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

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
  }, [currentPage]);

  return (
    <>
      <button
        className="block lg:hidden w-full text-sp-gray-500 dark:text-sp-gray-400 text-left pt-3 pb-6"
        aria-expanded={menuOpen}
        aria-controls="sidebar-menu"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <FontAwesomeIcon aria-hidden="true" icon={faBars} className="text-sm" />
        &nbsp;&nbsp;&nbsp;{currentPage}
      </button>
      <aside
        id="sidebar-menu"
        aria-label={ariaLabel}
        className={`${menuOpen ? 'block' : 'hidden lg:block'} lg:fixed w-64 shrink-0 lg:pl-0 lg:pr-6 pb-6 lg:mt-12`}
      >
        {children}
      </aside>
    </>
  );
};

export default MenuViewList;
