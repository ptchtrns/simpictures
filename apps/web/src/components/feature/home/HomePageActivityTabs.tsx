'use client';

import { Activity, ReactNode, useState } from 'react';
import { Tab, Tabs } from '@/components/common/Tabs';

type ActivityTab = 'blog' | 'vatsim' | 'ivao' | 'where2fly';

interface HomePageActivityTabsProps {
  blog: ReactNode;
  vatsim: ReactNode;
  ivao: ReactNode;
  where2fly: ReactNode;
}

const HomePageActivityTabs = ({
  blog,
  vatsim,
  ivao,
  where2fly,
}: HomePageActivityTabsProps) => {
  const [activityTab, setActivityTab] = useState<ActivityTab>('blog');

  return (
    <div className="lg:w-1/3 lg:shrink-0 flex flex-col">
      <Tabs gap={6} className="mb-2">
        <Tab
          active={activityTab === 'blog'}
          onClick={() => setActivityTab('blog')}
        >
          Blog
        </Tab>
        <Tab
          active={activityTab === 'vatsim'}
          onClick={() => setActivityTab('vatsim')}
        >
          VATSIM
        </Tab>
        <Tab
          active={activityTab === 'ivao'}
          onClick={() => setActivityTab('ivao')}
        >
          IVAO
        </Tab>
        <Tab
          active={activityTab === 'where2fly'}
          onClick={() => setActivityTab('where2fly')}
        >
          Where2Fly
        </Tab>
      </Tabs>
      <Activity mode={activityTab === 'blog' ? 'visible' : 'hidden'}>
        {blog}
      </Activity>
      <Activity mode={activityTab === 'vatsim' ? 'visible' : 'hidden'}>
        {vatsim}
      </Activity>
      <Activity mode={activityTab === 'ivao' ? 'visible' : 'hidden'}>
        {ivao}
      </Activity>
      <Activity mode={activityTab === 'where2fly' ? 'visible' : 'hidden'}>
        {where2fly}
      </Activity>
    </div>
  );
};

export default HomePageActivityTabs;
