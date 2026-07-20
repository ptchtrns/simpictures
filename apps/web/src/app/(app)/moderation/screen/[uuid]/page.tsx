import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsModerator } from '@/lib/utils/authPredicates';
import { fetchFullPictureData } from '@/services/pictures/getPictureData.service';
import SubmissionPictureCard from '@/components/feature/picture/SubmissionPicture';

export const metadata: Metadata = {
  title: 'Screening',
};

export default async function Page({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const user = await getSessionUser();
  if (!sessionUserIsModerator(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }
  if (!isValidUUID(uuid)) return notFound();

  const data = (await fetchFullPictureData([], [uuid], user))[0];
  console.log(data.screeningResponsible, user.id);
  if (!data) return notFound();
  if (data.screeningStatus != 'queued' || data.screeningResponsible != user.id)
    redirect('/moderation/screen');

  return <SubmissionPictureCard id={data.id} data={data} />;
}
