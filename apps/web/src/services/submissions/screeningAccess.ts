import 'server-only';

import { ok, err } from '@/lib/utils/result';
import {
  sessionUserIsDatabaseManager,
  sessionUserIsScreener,
  sessionUserIsSeniorScreener,
} from '@/lib/utils/authPredicates';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectIsEscalated,
  selectHasUnresolvedCustomFields,
  type PriorVote,
} from '@/db/queries/pictures';

/*
 * Each screening queue has its own role: escalated pictures belong to senior
 * screeners, pictures with unresolved uploader-typed values to database
 * managers, and the rest to screeners. Routes only check that the caller
 * screens at all, and a picture can be reached by id without its queue's
 * pull, so every action checks the picture itself here.
 */
export async function checkQueueAccess(
  pictureId: number,
  user: SessionUserRow,
) {
  const [isEscalated, hasCustomFields] = await Promise.all([
    selectIsEscalated(pictureId),
    selectHasUnresolvedCustomFields(pictureId),
  ]);

  if (isEscalated && !sessionUserIsSeniorScreener(user))
    return err({ reason: 'EscalatedSeniorScreenerOnly' as const });
  if (!isEscalated && hasCustomFields && !sessionUserIsDatabaseManager(user))
    return err({ reason: 'CustomFieldsDatabaseManagerOnly' as const });
  if (!isEscalated && !hasCustomFields && !sessionUserIsScreener(user))
    return err({ reason: 'ScreenerOnly' as const });

  return ok({ isEscalated, hasCustomFields });
}

/*
 * A decision rests on independent opinions, so nobody votes on their own
 * picture or twice on the same one. Saving custom fields and skipping are not
 * opinions and stay open. Takes the votes the decision itself is based on,
 * read after checkQueueAccess, so that a parallel request of the same screener
 * can never pass for the second opinion.
 */
export function checkVoteAccess(
  picture: { userId: number },
  priorVotes: PriorVote[],
  user: SessionUserRow,
) {
  const isDevelopment = process.env.APP_ENV === 'development';

  if (!isDevelopment && picture.userId === user.id)
    return err({ reason: 'OwnPicture' as const });
  if (priorVotes.some((vote) => vote.screenerId === user.id))
    return err({ reason: 'AlreadyVoted' as const });

  return ok(undefined);
}
