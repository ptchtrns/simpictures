import { notFound, redirect } from 'next/navigation';
import { Metadata } from 'next';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import {
  sessionUserCanScreen,
  sessionUserIsDatabaseManager,
  sessionUserIsScreener,
  sessionUserIsSeniorScreener,
} from '@/lib/utils/authPredicates';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import SubmissionPictureCard from '@/components/feature/moderation/SubmissionPicture';

export const metadata: Metadata = {
  title: 'Screening',
};

const Page = async ({ params }: { params: Promise<{ uuid: string }> }) => {
  const { uuid } = await params;
  const user = await getSessionUser();
  if (!sessionUserCanScreen(user)) {
    // if no user and no username in url
    redirect('/auth/');
  }
  if (!isValidUUID(uuid)) return notFound();

  const data = (await fetchPictures({ uuids: [uuid], user })).rows[0];
  if (!data) return notFound();
  if (data.status !== 'queued' || data.screeningResponsible != user.id)
    redirect('/moderation/screen');
  // Each queue has its own role, see checkQueueAccess. Don't hand anyone a
  // form every action of which would be refused.
  const hasCustomFields =
    (!data.aircraftId && !!data.aircraftName) ||
    (!data.airlineId && !!data.airlineName) ||
    data.addons.some((addon) => !addon.id);
  const canActOnQueue = data.isEscalated
    ? sessionUserIsSeniorScreener(user)
    : hasCustomFields
      ? sessionUserIsDatabaseManager(user)
      : sessionUserIsScreener(user);
  if (!canActOnQueue) redirect('/moderation/screen');

  return <SubmissionPictureCard id={data.id} data={data} />;
};

export default Page;
