import type { Metadata, Viewport } from "next";
import "../globals.css";
import { ReactNode, Suspense } from "react";
import AppHeader from "./components/AppHeader";

import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;

import { Balsamiq_Sans, Mulish } from "next/font/google";
import CookieMessage from "@/app/components/CookieMessage";
import ToastWrapper from "./components/ToastWrapper";
import ThemeWrapper from "../components/ThemeWrapper";
import NotificationWrapper from "./components/NotificationWrapper";
import AuthWrapper from "./components/AuthWrapper";
import UnverifiedMessage from "./components/UnverifiedMessage";

const mulish = Mulish({
  variable: "--font-mulish",
  subsets: ["latin"],
  weight: "variable",
});

const balsamiqSans = Balsamiq_Sans({
  variable: "--font-balsamiq-sans",
  subsets: ["latin"],
  weight: "700",
});

export const metadata: Metadata = {
  title: {
    template: "%s - SimPictures",
    default: "SimPictures",
  },
  description:
    "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
};

export const viewport: Viewport = {
  themeColor: "#1DA4DE",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <ThemeWrapper>
        <AuthWrapper>
          <NotificationWrapper>
            <div
              className={`${balsamiqSans.variable} font-sans bg-bw6 dark:bg-bw0 text-bw1 dark:text-bw6 relative`}
            >
              <Suspense>
                <AppHeader />
              </Suspense>
              <div className="pb-20 md:-pb-0 pt-4 md:pt-[5rem] overflow-auto mx-1.5 sm:mx-12 md:mx-28 xl:mx-48 2xl:mx-56 !min-h-[calc(100vh)]">
                {" "}
                {/* Padding top is calculated from two tailwind sizes, 20 and 6. So pt-6.5rem = pt-20 + pt-6 */}
                <div className="max-w-[1300px] mx-auto">
                  <ToastWrapper>
                    <UnverifiedMessage />
                    {children}
                    <CookieMessage bottomMenu />
                  </ToastWrapper>
                </div>
              </div>
            </div>
          </NotificationWrapper>
        </AuthWrapper>
      </ThemeWrapper>
    </html>
  );
}
