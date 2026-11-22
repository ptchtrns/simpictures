import type { MemberRow } from '@/db/queries/users';
import Member from './Member';
import MemberPictures from './MemberPictures';
import type { PageSearchParams } from '../picture/PictureFeedData';

const MemberPage = ({
  userObject,
  sameUserMode,
  searchParams,
}: {
  userObject: MemberRow;
  sameUserMode: boolean;
  searchParams: Promise<PageSearchParams>;
}) => {
  return (
    <>
      <Member userObject={userObject} sameUserMode={sameUserMode} />
      <MemberPictures
        userObject={userObject}
        sameUserMode={sameUserMode}
        searchParams={searchParams}
      />
    </>
  );
};

export default MemberPage;
