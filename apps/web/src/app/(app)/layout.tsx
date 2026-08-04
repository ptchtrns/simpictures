import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '../globals.css';
import { ReactNode } from 'react';
import { mulish } from '../fonts';

import '@fortawesome/fontawesome-svg-core/styles.css';
import { config } from '@fortawesome/fontawesome-svg-core';
config.autoAddCss = false;

import ThemeWrapper from '../../components/layout/ThemeWrapper';
import QueryClientWrapper from '@/components/layout/QueryClientWrapper';
import { AppShell } from '@/components/layout/AppShell';
import { getSessionUser } from '@/services/auth/getSessionUser';

export const metadata: Metadata = {
  title: {
    template: '%s - SimPictures',
    default: 'SimPictures',
  },
  description:
    'The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.',
};

export const viewport: Viewport = {
  themeColor: '#1DA4DE',
};

export default function RootLayout({
  children,
  pictureModal,
}: {
  children: ReactNode;
  pictureModal: ReactNode;
}) {
  const userPromise = getSessionUser();

  return (
    <html lang="en" className={`${mulish.variable}`} suppressHydrationWarning>
      <head>
        <Script id="set-theme" strategy="beforeInteractive">
          {`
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
          `}
        </Script>
      </head>
      <body>
        <ThemeWrapper>
          <QueryClientWrapper>
            <AppShell pictureModal={pictureModal} userPromise={userPromise}>
              {children}
            </AppShell>
          </QueryClientWrapper>
        </ThemeWrapper>
      </body>
    </html>
  );
}
