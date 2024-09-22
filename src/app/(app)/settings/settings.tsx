"use client"

import Modal from "@/app/components/Modal";
import { StyledHorizontalMenuButton, StyledHorizontalMenuButtonLink, StyledVerticalMenuButton, StyledVerticalMenuButtonLink } from "@/app/components/styledComponents/NavigationBar";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import { faCheck, faCircleInfo, faGear, faHeadset, faQuestion, faTicket, faUser } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Dispatch, ReactNode, SetStateAction, useState } from "react";

export default function Settings ({children}: {children: ReactNode}) {
  const [modal, setModal] = useState(false)
  return(
    <>
      <div className="justify-center flex flex-col 2xl:flex-row gap-x-6">
        <nav className="h-fit flex flex-row 2xl:flex-col wrap 2xl:w-[350px] 2xl:py-4">
          <StyledVerticalMenuButtonLink icon={faUser} href="/settings/profile" text="Profile" isExternal={false} className="hidden 2xl:block" />
          <StyledHorizontalMenuButtonLink icon={faUser} href="/settings/profile" text="Profile" isExternal={false} className="block 2xl:hidden" />
          <StyledVerticalMenuButtonLink icon={faGear} href="/settings/account" text="Account" isExternal={false} className="hidden 2xl:block" />
          <StyledHorizontalMenuButtonLink icon={faGear} href="/settings/account" text="Account" isExternal={false} className="block 2xl:hidden" />
          <StyledVerticalMenuButton icon={faTicket} text="Support" className="hidden 2xl:block" onClick={() => setModal(true)} />
          <StyledHorizontalMenuButton icon={faTicket} text="Support" className="block 2xl:hidden" onClick={() => setModal(true)} />
          <StyledVerticalMenuButtonLink icon={faCircleInfo} href="https://www.simpictures.com/policies/" text="Policies" isExternal={true} className="hidden 2xl:block" />
          <StyledHorizontalMenuButtonLink icon={faCircleInfo} href="https://www.simpictures.com/policies/" text="Policies" isExternal={true} className="block 2xl:hidden" />
        </nav>
        <div className="block-element with-border px-6 py-8 w-full">{children}</div>
      </div>
      <Modal isOpen={modal}>
        <h2 className="text-2xl font-bold dark:text-white mb-2">Need help?</h2>
        <p className="dark:text-white"><StyledLink isExternal href="mailto:support@simpictures.com">Reach out</StyledLink> at <span className="font-bold">support@simpictures.com</span></p>
        <p>Support will help with your matter as soon as possible.</p>
        <StyledButton text="Ok" icon={faCheck} onClick={() => setModal(false)} buttonClassName="btn btn-green" className="text-white mt-4 inline-block" />
      </Modal>
    </>
  )
}