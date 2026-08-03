import type { MemberRow } from '@/db/queries/users';
import Member from './Member';
import MemberPictures from './MemberPictures';

const MemberPage = ({
  userObject,
  sameUserMode,
}: {
  userObject: MemberRow;
  sameUserMode: boolean;
}) => {
  return (
    <>
      <Member userObject={userObject} sameUserMode={sameUserMode} />
      <MemberPictures userObject={userObject} sameUserMode={sameUserMode} />
    </>
  );
};

export default MemberPage;
