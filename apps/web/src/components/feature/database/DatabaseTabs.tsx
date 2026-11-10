'use client';

import { usePathname } from 'next/navigation';

import { Tab, Tabs } from '@/components/common/Tabs';

/* Sorting tabs of a database section, the current route's tab active. */
const DatabaseTabs = ({
  tabs,
}: {
  tabs: { href: string; label: string }[];
}) => {
  const pathname = usePathname();

  return (
    <Tabs className="h-8.5">
      {tabs.map(({ href, label }) => (
        <Tab key={href} href={href} active={pathname === href}>
          {label}
        </Tab>
      ))}
    </Tabs>
  );
};

export default DatabaseTabs;
