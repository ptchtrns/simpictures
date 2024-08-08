import type { Metadata } from 'next'
import {
  faGear, faUser, faCircleInfo, faTicket
} from "@fortawesome/free-solid-svg-icons";
import { StyledHorizontalMenuButtonLink, StyledVerticalMenuButtonLink } from "@/app/components/styledComponents/NavigationBar";
import Settings from './settings';

export const metadata: Metadata = {
  title: 'Settings',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
    return (
      <Settings>
        {children}
      </Settings>
    )
}
