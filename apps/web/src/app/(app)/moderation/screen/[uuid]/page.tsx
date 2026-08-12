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
import { isPictureEscalated } from '@/lib/utils/isPictureEscalated';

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
  if (data.status !== 'queued' || data.screeningResponsible != user.id)
    redirect('/moderation/screen');
  // Escalated pictures are the admins' call, so don't hand a screener a form
  // every action of which would be refused.
  if (isPictureEscalated(data.screenings) && !sessionUserIsAdmin(user))
    redirect('/moderation/screen');
  // Unresolved uploader-typed values are admin-only, see
  // pullCustomFieldSubmission.
  const hasCustomFields =
    (!data.aircraftId && !!data.aircraftName) ||
    (!data.airlineId && !!data.airlineName) ||
    data.addons.some((addon) => !addon.id);
  if (hasCustomFields && !sessionUserIsAdmin(user))
    redirect('/moderation/screen');

  return <SubmissionPictureCard id={data.id} data={data} />;
};

export default Page;
