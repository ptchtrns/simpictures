import type { SessionUserRow } from '@/db/queries/sessions';
import type { PreferredListStyle } from '@/lib/utils/listStyle';
import { ReactNode, Suspense } from 'react';
import AuthWrapper from './AuthWrapper';
import NotificationWrapper from '../feature/notifications/NotificationWrapper';
import ModalWrapper from './ModalWrapper';
import IdentityCheckWrapper from './IdentityCheckWrapper';
import GlobalLoadingWrapper from './GlobalLoadingWrapper';
import { ListStyleProvider } from '../feature/picture/ListStyleProvider';
import PictureModal from '../feature/picture/PictureModal';
import SkipToContent from './SkipToContent';
import TopLoadingBar from './TopLoadingBar';
import Header from './Header';
import HeaderSkeleton from './HeaderSkeleton';
import MobileNavigation from './MobileNavigation';
import MobileNavigationSkeleton from './MobileNavigationSkeleton';
import ChangelogModal from '../feature/changelog/ChangelogModal';
import UnverifiedMessage from './UnverifiedMessage';
import TwoFactorRequiredMessage from './TwoFactorRequiredMessage';
import Footer from './Footer';
import CookieMessage from '../feature/cookie/CookieMessage';

export const AppShell = ({
  children,
  userPromise,
  listStylePromise,
}: {
  children: ReactNode;
  userPromise: Promise<SessionUserRow | null>;
  listStylePromise: Promise<PreferredListStyle>;
}) => {
  return (
    <AuthWrapper userPromise={userPromise}>
      <NotificationWrapper>
        <ModalWrapper>
          <IdentityCheckWrapper>
            <GlobalLoadingWrapper>
              <ListStyleProvider listStylePromise={listStylePromise}>
                <div
                  className={`bg-sp-gray-100 dark:bg-sp-gray-900 text-sp-gray-700 dark:text-sp-gray-200 relative`}
                >
                  <SkipToContent />
                  <TopLoadingBar />
                  <Suspense fallback={<HeaderSkeleton />}>
                    <Header />
                  </Suspense>
                  <Suspense fallback={<MobileNavigationSkeleton />}>
                    <MobileNavigation />
                  </Suspense>
                  <ChangelogModal />
                  <main
                    id="main-content"
                    tabIndex={-1}
                    className="pt-4 md:pt-20 mx-3 sm:mx-12 md:mx-28 xl:mx-48 2xl:mx-56 min-h-[calc(100vh-250px)]!"
                  >
                    {' '}
                    {/* Padding top is calculated from two tailwind sizes, 20 and 6. So pt-6.5rem = pt-20 + pt-6 */}
                    <div className="max-w-325 mx-auto">
                      <UnverifiedMessage />
                      <TwoFactorRequiredMessage />
                      <Suspense fallback={null}>
                        <PictureModal />
                      </Suspense>
                      {children}
                      <CookieMessage bottomMenu />
                    </div>
                  </main>
                  <Footer />
                </div>
              </ListStyleProvider>
            </GlobalLoadingWrapper>
          </IdentityCheckWrapper>
        </ModalWrapper>
      </NotificationWrapper>
    </AuthWrapper>
  );
};
