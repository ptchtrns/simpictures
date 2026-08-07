import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import { selectPictureForCategorization } from '@/db/queries/pictures';
import CategorizePictureCard from '@/components/feature/moderation/CategorizePicture';

export const metadata: Metadata = {
  title: 'Categorize',
};

const Page = async ({ params }: { params: Promise<{ uuid: string }> }) => {
  const { uuid } = await params;
  const user = await getSessionUser();
  if (!sessionUserIsStaff(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }
  if (!isValidUUID(uuid)) return notFound();

  const data = (await fetchPictures({ uuids: [uuid], user })).rows[0];
  if (!data) return notFound();

  // The claim lives on a column the picture feed does not select, so it is
  // read separately rather than widened into every picture query.
  const claim = await selectPictureForCategorization(data.id);
  if (claim?.categorizationResponsible !== user.id)
    redirect('/moderation/categorize');

  return <CategorizePictureCard id={data.id} data={data} />;
};

export default Page;
