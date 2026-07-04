import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '../globals.css';
import { ReactNode, Suspense } from 'react';
import Header from '@/components/layout/Header';
import { mulish } from '../fonts';

import '@fortawesome/fontawesome-svg-core/styles.css';
import { config } from '@fortawesome/fontawesome-svg-core';
config.autoAddCss = false;

import CookieMessage from '@/components/feature/cookie/CookieMessage';
import ThemeWrapper from '../../components/layout/ThemeWrapper';
import NotificationWrapper from '../../components/feature/notifications/NotificationWrapper';
import AuthWrapper from '../../components/feature/auth/AuthWrapper';
import UnverifiedMessage from '../../components/layout/UnverifiedMessage';
import Footer from '@/components/layout/Footer';
import ModalWrapper from '../../components/layout/ModalWrapper';
import HeaderSkeleton from '@/components/layout/HeaderSkeleton';
import TopLoadingBar from '../../components/layout/TopLoadingBar';
import MobileNavigation from '@/components/layout/MobileNavigation';
import ChangelogModal from '@/components/feature/changelog/ChangelogModal';
import GlobalLoadingWrapper from '../../components/layout/GlobalLoadingWrapper';
import QueryClientWrapper from '@/components/layout/QueryClientWrapper';
import { PictureListProvider } from '@/components/feature/picture/PictureListProvider';
import SkipToContent from '@/components/layout/SkipToContent';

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
            <AuthWrapper>
              <NotificationWrapper>
                <ModalWrapper>
                  <GlobalLoadingWrapper>
                    <PictureListProvider>
                      <div
                        className={`bg-sp-gray-100 dark:bg-sp-gray-900 text-sp-gray-700 dark:text-sp-gray-200 relative`}
                      >
                        <SkipToContent />
                        <Suspense fallback={<HeaderSkeleton />}>
                          <TopLoadingBar />
                          <Header />
                          <MobileNavigation />
                          <ChangelogModal />
                        </Suspense>
                        <main
                          id="main-content"
                          tabIndex={-1}
                          className="pt-4 md:pt-20 mx-3 sm:mx-12 md:mx-28 xl:mx-48 2xl:mx-56 min-h-[calc(100vh-250px)]!"
                        >
                          {' '}
                          {/* Padding top is calculated from two tailwind sizes, 20 and 6. So pt-6.5rem = pt-20 + pt-6 */}
                          <div className="max-w-325 mx-auto">
                            <UnverifiedMessage />
                            {pictureModal}
                            {children}
                            <CookieMessage bottomMenu />
                          </div>
                        </main>
                        <Footer />
                      </div>
                    </PictureListProvider>
                  </GlobalLoadingWrapper>
                </ModalWrapper>
              </NotificationWrapper>
            </AuthWrapper>
          </QueryClientWrapper>
        </ThemeWrapper>
      </body>
    </html>
  );
}
