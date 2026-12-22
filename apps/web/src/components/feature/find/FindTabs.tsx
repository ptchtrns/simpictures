'use client';

import { usePathname, useSearchParams } from 'next/navigation';

import { Tab, Tabs } from '@/components/common/Tabs';
import { findCategoriesOf, findHref } from './findCategories';

/* Tabs of the find pages. The query is kept between them, filters are not. */
const FindTabs = ({ isDatabaseManager }: { isDatabaseManager: boolean }) => {
  const pathname = usePathname();
  const q = useSearchParams().get('q');

  return (
    <Tabs className="h-8.5">
      {findCategoriesOf(isDatabaseManager).map(({ href, label }) => (
        <Tab key={href} href={findHref(href, q)} active={pathname === href}>
          {label}
        </Tab>
      ))}
    </Tabs>
  );
};

export default FindTabs;
