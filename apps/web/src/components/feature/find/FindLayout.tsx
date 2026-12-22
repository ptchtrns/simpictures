import { type ReactNode, Suspense } from 'react';

import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { getSessionUser } from '@/services/auth/getSessionUser';
import FindSearchBar from './FindSearchBar';
import FindTabs from './FindTabs';

const UserTabs = async () => {
  const user = await getSessionUser();

  return <FindTabs isDatabaseManager={sessionUserIsDatabaseManager(user)} />;
};

const FindLayout = ({ children }: { children: ReactNode }) => (
  <>
    <div className="md:hidden mb-4">
      <Suspense>
        <FindSearchBar />
      </Suspense>
    </div>
    <h1 className="sr-only">Find</h1>
    <div className="flex flex-col gap-4">
      <Suspense fallback={<div className="h-8.5" />}>
        <UserTabs />
      </Suspense>
      {children}
    </div>
  </>
);

export default FindLayout;
