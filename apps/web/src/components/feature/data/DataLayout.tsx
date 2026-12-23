import type { ReactNode } from 'react';

import DataTabs from '@/components/feature/data/DataTabs';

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

type Props = { title: string; tabs: DataTab[]; children: ReactNode };

/* Title and tabs of a data section, kept while switching tabs. */
const DataLayout = ({ title, tabs, children }: Props) => (
  <div className="flex flex-col gap-4">
    <h1 className="text-xl font-bold">{title}</h1>
    <DataTabs tabs={tabs} />
    {children}
  </div>
);

export default DataLayout;
