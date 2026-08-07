import { Suspense } from 'react';
import MemberTabs from './MemberTabs';
import type { MemberRow } from '@/db/queries/users';
import PictureListSkeleton from '../picture/PictureListSkeleton';
import { PictureListData } from '../picture/PictureListData';

const MemberPictures = ({
  userObject,
  sameUserMode,
}: {
  userObject: MemberRow;
  sameUserMode: boolean;
}) => {
  return (
    <>
      <MemberTabs sameUserMode={sameUserMode} />
      <Suspense fallback={<PictureListSkeleton />}>
        <PictureListData
          filter={{ status: 'published', userId: userObject.id }}
          originUrl={`/member/${userObject.username}`}
        />
      </Suspense>
    </>
  );
};

export default MemberPictures;
