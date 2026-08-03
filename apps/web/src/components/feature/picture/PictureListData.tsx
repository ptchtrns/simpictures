import PictureList from './PictureList';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { PicturesFilter } from '@/db/queries/pictures';

export const PictureListData = async ({
  filter,
  originUrl,
}: {
  filter: PicturesFilter;
  originUrl: string;
}) => {
  const user = await getSessionUser();
  const { rows, nextCursor } = await fetchPictures({ filter, user });

  return (
    <PictureList
      filter={filter}
      originUrl={originUrl}
      initialData={{
        data: rows,
        cursor: nextCursor != null ? String(nextCursor) : null,
      }}
    />
  );
};
