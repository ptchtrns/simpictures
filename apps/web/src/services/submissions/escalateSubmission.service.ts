import 'server-only';

import discordLogger from '@/services/discordLogger.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type { EscalateSubmissionPayload } from '@/schemas/picture.schema';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  updatePictureEscalated,
  insertPictureScreening,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function escalateSubmission(
  payload: EscalateSubmissionPayload,
  user: SessionUser,
) {
  const [configError, config] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const { picture, screenerNotes } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (
    pictureObject.screeningStatus === 'rejected' ||
    pictureObject.screeningStatus === 'accepted'
  )
    return err({ reason: 'DecisionAlreadyTaken' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await insertPictureScreening(
    picture,
    user.id,
    'escalate',
    null,
    screenerNotes ?? '',
    false,
  );

  await updatePictureEscalated(picture);

  await discordLogger(
    'Picture escalated',
    `[${user.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${user.username}) escalated [submission](${config.NEXT_PUBLIC_BASE_URL}/picture/preview/${pictureObject.previewUuid}) by [${authorObject?.username}](${config.NEXT_PUBLIC_BASE_URL}/member/${authorObject?.username})`,
  );

  return ok(undefined);
}
