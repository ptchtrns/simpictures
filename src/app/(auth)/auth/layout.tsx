import { Suspense } from "react";
import Loading from "./loading";

import type { Metadata, Viewport } from "next";
import "../../globals.css";
import React from "react";

import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;

import CookieMessage from "@/app/components/CookieMessage";
import TopLoadingBar from "@/app/components/TopLoadingBar";
import { mulish } from "@/app/fonts";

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
        <TopLoadingBar />
        <div className="text-sp-gray-700 dark:text-sp-gray-100">
          <Suspense fallback={<Loading />}>
            <main className="bg-white dark:bg-sp-gray-700 md:bg-sp-gray-100 dark:md:bg-sp-gray-900 h-screen w-full overflow-auto">
              <div className="block-element with-border with-rounded md:w-[600px] mx-auto md:mt-24 md:mb-12">
                <div className="w-full p-12">{children}</div>
              </div>
            </main>
          </Suspense>
        </div>
        <CookieMessage />
      </body>
    </html>
  );
}
