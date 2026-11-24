import { Suspense, type ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import DataTabs from '@/components/feature/data/DataTabs';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';

type DataTab = { href: string; label: string };

export const airlineTabs: DataTab[] = [
  { href: '/data/airlines', label: 'A to Z' },
  { href: '/data/airlines/countries', label: 'Country' },
];

export const addonTabs: DataTab[] = [
  { href: '/data/addons', label: 'Flight simulators' },
  { href: '/data/addons/aircraft', label: 'Aircraft' },
  { href: '/data/addons/airports', label: 'Airports' },
  { href: '/data/addons/developers', label: 'Developers' },
  { href: '/data/addons/groups', label: 'Groups' },
];

type Props = { title: string; tabs?: DataTab[]; children: ReactNode };

/*
 * Hides the section from non-managers. Layouts don't rerun on navigation, so
 * every page still checks the role itself.
 */
const DataShell = async ({ title, tabs, children }: Props) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">{title}</h1>
      {tabs && <DataTabs tabs={tabs} />}
      {children}
    </div>
  );
};

/* Title and tabs of a data section, kept while switching tabs. */
const DataLayout = (props: Props) => (
  <Suspense fallback={<LoadingAnimationCircle className="my-32" />}>
    <DataShell {...props} />
  </Suspense>
);

export default DataLayout;
