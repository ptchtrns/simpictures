import type { MemberRow } from '@/db/queries/users';
import PictureFeedData, {
  type PageSearchParams,
} from '../picture/PictureFeedData';

const MemberPictures = ({
  userObject,
  sameUserMode,
  searchParams,
}: {
  userObject: MemberRow;
  sameUserMode: boolean;
  searchParams: Promise<PageSearchParams>;
}) => {
  return (
    <PictureFeedData
      variant="member"
      sameUserMode={sameUserMode}
      baseFilter={{ userId: userObject.id }}
      pagePath={`/member/${userObject.username}`}
      searchParams={searchParams}
    />
  );
};

export default MemberPictures;
