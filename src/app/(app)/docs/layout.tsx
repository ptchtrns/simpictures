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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const currentPage = (() => {
    switch (pathname) {
      case "/docs/about":
        return "About";
      case "/docs/faq":
        return "FAQ";
      case "/docs/guidelines":
        return "Guidelines";
      case "/docs/privacy":
        return "Privacy Policy";
      case "/docs/terms":
        return "Terms of Service";
      case "/docs/cookies":
        return "Cookies";
      default:
        return "Menu";
    }
  })();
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
