import type { Metadata, Viewport } from "next";
import "../globals.css";
import { ReactNode, Suspense } from "react";
import Header from "./components/Header";
import { mulish } from "../fonts";

import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;

import CookieMessage from "@/app/components/CookieMessage";
import ThemeWrapper from "../components/ThemeWrapper";
import NotificationWrapper from "./components/NotificationWrapper";
import AuthWrapper from "./components/AuthWrapper";
import UnverifiedMessage from "./components/UnverifiedMessage";
import Footer from "./components/Footer";
import ModalWrapper from "../components/ModalWrapper";
import HeaderSkeleton from "./components/HeaderSkeleton";
import TopLoadingBar from "../components/TopLoadingBar";
import MobileNavigation from "./components/MobileNavigation";
import ChangelogModal from "./components/ChangelogModal";
import GlobalLoadingWrapper from "./components/GlobalLoadingWrapper";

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
    <html lang="en" className="" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (() => {
                try {
                  const theme = localStorage.getItem("theme");
                  if (theme === "light" || theme === "dark") {
                    document.documentElement.classList.add(theme);
                  } else {
                    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                    document.documentElement.classList.add(prefersDark ? "dark" : "light");
                  }
                } catch(_) {}
              })();
            `,
          }}
        />
      </head>
      <body className={`${mulish.variable} font-sans`}>
        <ThemeWrapper>
          <AuthWrapper>
            <NotificationWrapper>
              <ModalWrapper>
                <GlobalLoadingWrapper>
                  <div
                    className={`bg-sp-gray-100 dark:bg-sp-gray-900 text-sp-gray-700 dark:text-sp-gray-100 relative`}
                  >
                    <Suspense fallback={<HeaderSkeleton />}>
                      <TopLoadingBar />
                      <Header />
                      <MobileNavigation />
                      <ChangelogModal />
                    </Suspense>
                    <div className="pt-4 md:pt-[5rem] mx-3 sm:mx-12 md:mx-28 xl:mx-48 2xl:mx-56 !min-h-[calc(100vh-250px)]">
                      {" "}
                      {/* Padding top is calculated from two tailwind sizes, 20 and 6. So pt-6.5rem = pt-20 + pt-6 */}
                      <div className="max-w-[1300px] mx-auto">
                        <UnverifiedMessage />
                        {children}
                        <CookieMessage bottomMenu />
                      </div>
                    </div>
                    <Footer />
                  </div>
                </GlobalLoadingWrapper>
              </ModalWrapper>
            </NotificationWrapper>
          </AuthWrapper>
        </ThemeWrapper>
      </body>
    </html>
  );
}
