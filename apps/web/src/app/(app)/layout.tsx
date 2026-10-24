import type { Metadata, Viewport } from 'next';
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
import { getListStyle } from '@/services/pictures/listStyle.service';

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

const RootLayout = ({
  children,
  pictureModal,
}: {
  children: ReactNode;
  pictureModal: ReactNode;
}) => {
  const userPromise = getSessionUser();
  const listStylePromise = getListStyle();

  return (
    <html lang="en" className={`${mulish.variable}`} suppressHydrationWarning>
      <head>
        <script
          id="set-theme"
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
      <body>
        <ThemeWrapper>
          <QueryClientWrapper>
            <AppShell
              pictureModal={pictureModal}
              userPromise={userPromise}
              listStylePromise={listStylePromise}
            >
              {children}
            </AppShell>
          </QueryClientWrapper>
        </ThemeWrapper>
      </body>
    </html>
  );
};

export default RootLayout;
