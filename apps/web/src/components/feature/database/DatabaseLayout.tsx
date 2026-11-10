import { Suspense, type ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import DatabaseTabs from '@/components/feature/database/DatabaseTabs';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';

type DatabaseTab = { href: string; label: string };

export const airlineTabs: DatabaseTab[] = [
  { href: '/database/airlines', label: 'A to Z' },
  { href: '/database/airlines/countries', label: 'Country' },
];

export const addonTabs: DatabaseTab[] = [
  { href: '/database/addons', label: 'A to Z' },
  { href: '/database/addons/types', label: 'Type' },
  { href: '/database/addons/aircraft', label: 'Aircraft' },
  { href: '/database/addons/airports', label: 'Airports' },
  { href: '/database/addons/developers', label: 'Developers' },
  { href: '/database/addons/flightsims', label: 'Flight simulators' },
  { href: '/database/addons/groups', label: 'Groups' },
];

type Props = { title: string; tabs: DatabaseTab[]; children: ReactNode };

/*
 * Hides the section from non-managers. Layouts don't rerun on navigation, so
 * every page still checks the role itself.
 */
const DatabaseShell = async ({ title, tabs, children }: Props) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{title}</h1>
      <DatabaseTabs tabs={tabs} />
      {children}
    </div>
  );
};

/* Title and tabs of a database section, kept while switching tabs. */
const DatabaseLayout = (props: Props) => (
  <Suspense fallback={<LoadingAnimationCircle className="my-32" />}>
    <DatabaseShell {...props} />
  </Suspense>
);

export default DatabaseLayout;
