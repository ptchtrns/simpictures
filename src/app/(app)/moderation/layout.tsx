import Link from "next/link";

import type { Metadata } from 'next'

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGear, faUser, faCircleInfo, faTicket,
  faThumbsUp,
  faListCheck,
  faUsers,
  faComments,
  faPersonCircleQuestion,
  faDatabase,
  faPlane,
  faTriangleExclamation,
  faHeadset,
  faBookOpen,
  faBook,
  faClockRotateLeft,
  faEye,
  faToolbox
} from "@fortawesome/free-solid-svg-icons";
import { StyledHorizontalMenuButtonLink, StyledVerticalMenuButtonLink } from "@/app/components/styledComponents/NavigationBar";
import { faSlack } from "@fortawesome/free-brands-svg-icons";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Moderation"
  }
}

const MenuButton = ({linkTo, linkText, icon, isExternal}: {linkTo: string, linkText: string, icon: any, isExternal: boolean}) => {
  return(
    <>
      <StyledVerticalMenuButtonLink icon={icon} href={linkTo} text={linkText} isExternal={isExternal} className="hidden 2xl:block" />
      <StyledHorizontalMenuButtonLink icon={icon} href={linkTo} text={linkText} isExternal={isExternal} className="block 2xl:hidden" />
    </>
  )
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
    return (
      <div className="justify-center flex flex-col 2xl:flex-row gap-x-6">
        <nav className="h-fit flex flex-row 2xl:flex-col wrap 2xl:w-[350px] 2xl:py-4">
          <div className="mb-2 font-bold hidden 2xl:block">Tools</div>
          <MenuButton linkTo="/moderation/submissions" linkText="Submissions" icon={faListCheck} isExternal={false} />
          <MenuButton linkTo="/moderation/logs" linkText="Logs" icon={faEye} isExternal={false} />
          <MenuButton linkTo="/moderation/operations" linkText="Operations" icon={faTriangleExclamation} isExternal={false} />
          <div className="mt-4 mb-2 font-bold hidden 2xl:block">External services</div>
          <MenuButton linkTo="https://simpictures.atlassian.net/jira/servicedesk/projects/SPS/queues/custom/1" linkText="JSM" icon={faTicket} isExternal={true} />
          <MenuButton linkTo="https://www.notion.so/cf5aa01ccd91468e85533b37fd46f8a4" linkText="Notion" icon={faBook} isExternal={true} />
          <MenuButton linkTo="https://simpictures.slack.com/" linkText="Slack" icon={faSlack} isExternal={true} />
          <MenuButton linkTo="https://supabase.com/dashboard/project/awsmwpnazybodagmclgp/editor" linkText="Supabase" icon={faDatabase} isExternal={true} />
          <MenuButton linkTo="https://simpictures.retool.com/apps/d9891066-5814-11ef-8b28-9764c8047f2d/SimPictures%20moderation" linkText="Retool" icon={faToolbox} isExternal={true} />
          <div className="mt-4 mb-2 font-bold hidden 2xl:block">External resources</div>
          <MenuButton linkTo="https://www.icao.int/publications/doc8643/pages/search.aspx" linkText="ICAO Database" icon={faPlane} isExternal={true} />
          <MenuButton linkTo="https://www.airfleets.net/flightlog/search.htm" linkText="Airfleets Flightlog" icon={faClockRotateLeft} isExternal={true} />
        </nav>
        <div className="w-full">{children}</div>
      </div>
    )
}
