import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserIsAdmin,
  sessionUserIsScreener,
} from '@/lib/utils/authPredicates';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import SubmissionPictureCard from '@/components/feature/moderation/SubmissionPicture';

export const metadata: Metadata = {
  title: 'Screening',
};

const Page = async ({ params }: { params: Promise<{ uuid: string }> }) => {
  const { uuid } = await params;
  const user = await getSessionUser();
  if (!sessionUserIsScreener(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }
  if (!isValidUUID(uuid)) return notFound();

  const data = (await fetchPictures({ uuids: [uuid], user })).rows[0];
  if (!data) return notFound();
  if (
    !['queued', 'escalated'].includes(data.status ?? '') ||
    data.screeningResponsible != user.id
  )
    redirect('/moderation/screen');
  // Escalated pictures are the admins' call, so don't hand a screener a form
  // every action of which would be refused.
  if (data.status === 'escalated' && !sessionUserIsAdmin(user))
    redirect('/moderation/screen');
  // Uploader-typed (unresolved) aircraft/airline is admin-only — see
  // pullSubmission.service.ts's pullCustomFieldSubmission.
  const hasCustomFields =
    (!data.aircraftId && !!data.aircraftName) ||
    (!data.airlineId && !!data.airlineName);
  if (hasCustomFields && !sessionUserIsAdmin(user))
    redirect('/moderation/screen');

  return <SubmissionPictureCard id={data.id} data={data} />;
};

export default Page;
