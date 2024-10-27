"use client"

import type { Metadata } from 'next'

import {
  faGear, faUser, faCircleInfo, faTicket,
  faListCheck,
  faEye,
  faTriangleExclamation,
  faBook,
  faDatabase,
  faToolbox,
  faPlane,
  faClockRotateLeft,
} from "@fortawesome/free-solid-svg-icons";
import { StyledVerticalMenuButtonLink } from "@/app/components/styledComponents/NavigationBar";
import { faSlack } from "@fortawesome/free-brands-svg-icons";
import MenuViewWrapper from "@/app/components/MenuViewWrapper";
import MenuViewList from "@/app/components/MenuViewList";
import MenuViewContent from "@/app/components/MenuViewContent";
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
/* 
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Moderation"
  }
} */

/* const MenuButton = ({linkTo, linkText, icon, isExternal}: {linkTo: string, linkText: string, icon: any, isExternal: boolean}) => {
  return(
    <>
      <StyledVerticalMenuButtonLink icon={icon} href={linkTo} text={linkText} isExternal={isExternal} className="hidden 2xl:block" />
      <StyledHorizontalMenuButtonLink icon={icon} href={linkTo} text={linkText} isExternal={isExternal} className="block 2xl:hidden" />
    </>
  )
} */

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [currentPage, setCurrentPage] = useState("Menu")
  useEffect(() => {
    switch(pathname) {
      case "/moderation/submissions":
        setCurrentPage("Submissions")
        break
      case "/moderation/logs":
        setCurrentPage("Logs")
        break
      default:
        setCurrentPage("Menu")
        break
    }
  }, [pathname])
    return (
      <MenuViewWrapper>
        <MenuViewList currentPage={currentPage}>
          <div className="mb-2 font-bold">Tools</div>
          <StyledVerticalMenuButtonLink icon={faListCheck} href="/moderation/submissions" text="Submissions" isExternal={false} />
          <StyledVerticalMenuButtonLink icon={faEye} href="/moderation/logs" text="Logs" isExternal={false} />
          <div className="mt-4 mb-2 font-bold">External services</div>
          <StyledVerticalMenuButtonLink href="https://simpictures.atlassian.net/jira/servicedesk/projects/SPS/queues/custom/1" text="JSM" icon={faTicket} isExternal={true} />
          <StyledVerticalMenuButtonLink href="https://www.notion.so/cf5aa01ccd91468e85533b37fd46f8a4" text="Notion" icon={faBook} isExternal={true} />
          <StyledVerticalMenuButtonLink href="https://simpictures.slack.com/" text="Slack" icon={faSlack} isExternal={true} />
          <StyledVerticalMenuButtonLink href="https://supabase.com/dashboard/project/awsmwpnazybodagmclgp/editor" text="Supabase" icon={faDatabase} isExternal={true} />
          <StyledVerticalMenuButtonLink href="https://simpictures.retool.com/apps/d9891066-5814-11ef-8b28-9764c8047f2d/SimPictures%20moderation" text="Retool" icon={faToolbox} isExternal={true} />
          <div className="mt-4 mb-2 font-bold">External resources</div>
          <StyledVerticalMenuButtonLink href="https://www.icao.int/publications/doc8643/pages/search.aspx" text="ICAO Database" icon={faPlane} isExternal={true} />
          <StyledVerticalMenuButtonLink href="https://www.airfleets.net/flightlog/search.htm" text="Airfleets Flightlog" icon={faClockRotateLeft} isExternal={true} />
        </MenuViewList>
        <MenuViewContent>
          <div className="w-full">
            {children}
          </div>
        </MenuViewContent>
      </MenuViewWrapper>
    )
}
