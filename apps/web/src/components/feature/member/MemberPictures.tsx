import type { MemberRow } from '@/db/queries/users';
import PictureFeed from '../picture/PictureFeed';
import { fetchPictureListPage } from '@/services/pictures/getPictures.service';

const MemberPictures = ({
  userObject,
  sameUserMode,
}: {
  userObject: MemberRow;
  sameUserMode: boolean;
}) => {
  const initialFilter = {
    status: 'published' as const,
    userId: userObject.id,
  };
  return (
    <PictureFeed
      variant="member"
      sameUserMode={sameUserMode}
      initialFilter={initialFilter}
      initialData={fetchPictureListPage(initialFilter)}
    />
  );
};

export default MemberPictures;
