import { Suspense } from "react";
import Loading from "./loading";

import type { Metadata, Viewport } from "next";
import "../../globals.css";
import React from "react";

import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;

import CookieMessage from "@/components/feature/cookie/CookieMessage";
import TopLoadingBar from "@/components/layout/TopLoadingBar";
import { mulish } from "@/app/fonts";
import BlockElement from "@/components/common/BlockElement";

export const metadata: Metadata = {
  title: {
    template: "%s - SimPictures",
    default: "Authenticate - SimPictures",
  },
  description:
    "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
};

export const viewport: Viewport = {
  themeColor: "#1DA4DE",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${mulish.variable}`} suppressHydrationWarning>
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
      <body
        className={`text-sp-gray-700 dark:text-sp-gray-100`}
      >
        <TopLoadingBar />
        <Suspense fallback={<Loading />}>
          <main className="bg-white dark:bg-sp-gray-700 md:bg-sp-gray-100 dark:md:bg-sp-gray-900 h-screen w-full overflow-auto">
            <BlockElement className="md:w-150 mx-auto md:mt-24 md:mb-12">
              <div className="w-full p-12">{children}</div>
            </BlockElement>
          </main>
        </Suspense>
        <CookieMessage />
      </body>
    </html>
  );
}
