"use client";

import { faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ReactNode, useEffect, useState } from "react";

const MenuViewList = ({
  children,
  currentPage,
}: {
  children: ReactNode;
  currentPage: string;
}) => {
  const [menuOpen, setMenuOpen] = useState<boolean | null>(null);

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
    window.addEventListener("resize", updateScrollWidth);

    // Cleanup the event listener on unmount
    return () => window.removeEventListener("resize", updateScrollWidth);
  }, []);

  useEffect(() => {
    if (window.innerWidth < 1024) setMenuOpen(false);
  }, [currentPage]);

  return (
    <>
      <button
        className="block lg:hidden w-full text-color-secondary text-left pt-3 pb-6"
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        <FontAwesomeIcon icon={faBars} className="text-sm" />
        &nbsp;&nbsp;&nbsp;{currentPage}
      </button>
      <div
        className={`${menuOpen ? "block" : "hidden lg:block"} lg:fixed w-80 flex-shrink-0 lg:pl-0 lg:pr-6 pb-6 lg:mt-12`}
      >
        {children}
      </div>
    </>
  );
};

export default MenuViewList;
