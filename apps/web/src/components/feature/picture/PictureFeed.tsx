'use client';

import { Suspense, useState } from 'react';
import type { PictureStatus, PicturesFilter } from '@/db/queries/pictures';
import HomeTabs from '../home/HomeTabs';
import MemberTabs from '../member/MemberTabs';
import PictureList from './PictureList';
import PictureListSkeleton from './PictureListSkeleton';
import type { PictureListResponse } from './pictureQueries';

/** Status tabs over a picture list, the tabs render before the data arrives. */
const PictureFeed = ({
  variant,
  sameUserMode = false,
  initialFilter,
  initialData,
}: {
  variant: 'home' | 'member';
  sameUserMode?: boolean;
  initialFilter: PicturesFilter & { status: PictureStatus };
  /** First page for initialFilter, left unawaited so it streams in. */
  initialData: Promise<PictureListResponse>;
}) => {
  const [status, setStatus] = useState(initialFilter.status);
  // Server data is only valid until the first tab switch. Coming back later
  // would otherwise revive it as fresh once its cache entry is collected.
  const [hasSwitched, setHasSwitched] = useState(false);
  const filter = { ...initialFilter, status };

  const changeStatus = (next: PictureStatus) => {
    setHasSwitched(true);
    setStatus(next);
  };

  return (
    <>
      {variant === 'home' ? (
        <HomeTabs status={status} onStatusChange={changeStatus} />
      ) : (
        <MemberTabs
          sameUserMode={sameUserMode}
          status={status}
          onStatusChange={changeStatus}
        />
      )}
      <Suspense fallback={<PictureListSkeleton />}>
        <PictureList
          filter={filter}
          initialData={hasSwitched ? undefined : initialData}
        />
      </Suspense>
    </>
  );
};

export default PictureFeed;
