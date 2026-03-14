"use client";

import MenuViewContent from "@/components/feature/sidebar/MenuViewContent";
import MenuViewList from "@/components/feature/sidebar/MenuViewList";
import MenuViewWrapper from "@/components/feature/sidebar/MenuViewWrapper";
import Modal from "@/components/common/Modal";
import {
  StyledVerticalMenuButton,
  StyledVerticalMenuButtonLink,
} from "@/components/feature/sidebar/NavigationBar";
import { Button } from "@/components/common/Button";
import { ThemedLink } from "@/components/common/ThemedLink";
import {
  faBell,
  faCheck,
  faCircleInfo,
  faGear,
  faTicket,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import { usePathname } from "next/navigation";
import { ReactNode, useState } from "react";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState(false);
  const pathname = usePathname();
  const pageTitles: Record<string, string> = {
    "/settings/profile": "Profile",
    "/settings/notifications": "Notifications & Newsletter",
    "/settings/account": "Account",
  };
  const currentPage = pageTitles[pathname] ?? "Menu";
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
          {children}
        </MenuViewContent>
      </MenuViewWrapper>
      <Modal isOpen={modal} setIsOpen={setModal}>
        <h2 className="text-2xl font-bold dark:text-white mb-2">Need help?</h2>
        <p className="dark:text-white">
          <ThemedLink isExternal href="mailto:support@simpictures.com">
            Reach out
          </ThemedLink>{" "}
          at <span className="font-bold">support@simpictures.com</span>
        </p>
        <p>Support will help with your matter as soon as possible.</p>
        <Button
          text="Ok"
          icon={faCheck}
          onClick={() => setModal(false)}
          variant="green"
          className="mt-4"
        />
      </Modal>
    </>
  );
}
