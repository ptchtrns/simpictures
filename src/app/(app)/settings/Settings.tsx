"use client";

import MenuViewContent from "@/app/components/MenuViewContent";
import MenuViewList from "@/app/components/MenuViewList";
import MenuViewWrapper from "@/app/components/MenuViewWrapper";
import Modal from "@/app/components/Modal";
import {
  StyledVerticalMenuButton,
  StyledVerticalMenuButtonLink,
} from "@/app/components/styledComponents/NavigationBar";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import {
  faBell,
  faCheck,
  faCircleInfo,
  faGear,
  faTicket,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";

export default function Settings({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState(false);
  const pathname = usePathname();
  const [currentPage, setCurrentPage] = useState("Menu");
  useEffect(() => {
    switch (pathname) {
      case "/settings/profile":
        setCurrentPage("Profile");
        break;
      case "/settings/notifications":
        setCurrentPage("Notifications & Newsletter");
        break;
      case "/settings/account":
        setCurrentPage("Account");
        break;
      default:
        setCurrentPage("Menu");
        break;
    }
  }, [pathname]);
  return (
    <>
      <MenuViewWrapper>
        <MenuViewList currentPage={currentPage}>
          <StyledVerticalMenuButtonLink
            icon={faUser}
            href="/settings/profile"
            text="Profile"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faBell}
            href="/settings/notifications"
            text="Notifications & Newsletter"
            isExternal={false}
          />
          <StyledVerticalMenuButtonLink
            icon={faGear}
            href="/settings/account"
            text="Account"
            isExternal={false}
          />
          <StyledVerticalMenuButton
            icon={faTicket}
            onClick={() => setModal(true)}
            text="Support"
          />
          <StyledVerticalMenuButtonLink
            icon={faCircleInfo}
            href="https://www.simpictures.com/docs/"
            text="Info"
            isExternal={false}
          />
        </MenuViewList>
        <MenuViewContent>
          <div className="block-element with-border px-6 py-8 w-full">
            {children}
          </div>
        </MenuViewContent>
      </MenuViewWrapper>
      <Modal isOpen={modal} setIsOpen={setModal}>
        <h2 className="text-2xl font-bold dark:text-white mb-2">Need help?</h2>
        <p className="dark:text-white">
          <StyledLink isExternal href="mailto:support@simpictures.com">
            Reach out
          </StyledLink>{" "}
          at <span className="font-bold">support@simpictures.com</span>
        </p>
        <p>Support will help with your matter as soon as possible.</p>
        <StyledButton
          text="Ok"
          icon={faCheck}
          onClick={() => setModal(false)}
          buttonClassName="btn btn-sp-green-400"
          className="text-white mt-4 inline-block"
        />
      </Modal>
    </>
  );
}
