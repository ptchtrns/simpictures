import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import SubmissionPictureCard from '@/components/feature/moderation/SubmissionPicture';
import { PictureReports } from '@/components/feature/moderation/Reports';

export const metadata: Metadata = {
  title: 'Edit picture',
};

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  const user = await getSessionUser();
  if (!sessionUserIsAdmin(user)) redirect('/auth/');
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const data = (await fetchPictures({ ids: [id], user, allScreenings: true }))
    .rows[0];
  if (
    !data ||
    (data.status !== 'queued' &&
      data.status !== 'accepted' &&
      data.status !== 'rejected')
  )
    notFound();

  return (
    <div className="flex flex-col gap-4">
      <SubmissionPictureCard id={data.id} data={data} mode="admin" />
      <PictureReports pictureId={data.id} />
    </div>
  );
};

export default Page;
