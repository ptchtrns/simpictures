"use client";

import MenuViewContent from "@/app/components/MenuViewContent";
import MenuViewList from "@/app/components/MenuViewList";
import MenuViewWrapper from "@/app/components/MenuViewWrapper";
import { StyledVerticalMenuButtonLink } from "@/app/components/styledComponents/NavigationBar";
import {
  faBook,
  faCloud,
  faCookie,
  faFileLines,
  faQuestion,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [currentPage, setCurrentPage] = useState("Menu");
  useEffect(() => {
    switch (pathname) {
      case "/docs/about":
        setCurrentPage("About");
        break;
      case "/docs/faq":
        setCurrentPage("FAQ");
        break;
      case "/docs/guidelines":
        setCurrentPage("Guidelines");
        break;
      case "/docs/privacy":
        setCurrentPage("Privacy Policy");
        break;
      case "/docs/terms":
        setCurrentPage("Terms of Service");
        break;
      case "/docs/cookies":
        setCurrentPage("Cookies");
        break;
      default:
        setCurrentPage("Menu");
        break;
    }
  }, [pathname]);
  return (
    <div className="items-center">
      <MenuViewWrapper>
        <MenuViewList currentPage={currentPage}>
          <StyledVerticalMenuButtonLink
            icon={faCloud}
            href="/docs/about"
            text="About"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faQuestion}
            href="/docs/faq"
            text="FAQ"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faBook}
            href="/docs/guidelines"
            text="Guidelines"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faFileLines}
            href="/docs/terms"
            text="Terms of Service"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faShieldHalved}
            href="/docs/privacy"
            text="Privacy Policy"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faCookie}
            href="/docs/cookies"
            text="Cookies"
            isExternal={false}
          />
        </MenuViewList>
        <MenuViewContent>{children}</MenuViewContent>
      </MenuViewWrapper>
    </div>
  );
}
