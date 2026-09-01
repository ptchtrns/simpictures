import 'server-only';

import { USER_ROLE } from '@simpictures/shared';
import {
  deleteUserRole,
  insertUserRole,
  selectUserAcceptRatio,
} from '@/db/queries/users';

const MIN_ACCEPTED_TOTAL = 30;
const MIN_ACCEPT_RATIO = 0.8;

/*
 * Re-evaluates the 'good_uploader' role after every accept/reject decision.
 * The ratio can cross the threshold in either direction, so this runs from
 * both submission services, not just the accept path.
 */
export async function syncGoodUploaderRole(userId: number): Promise<void> {
  const { accepted, rejected } = await selectUserAcceptRatio(userId);
  const total = accepted + rejected;

  const qualifies =
    total >= MIN_ACCEPTED_TOTAL && accepted / total >= MIN_ACCEPT_RATIO;

  if (qualifies) await insertUserRole(userId, USER_ROLE.GOOD_UPLOADER, null);
  else await deleteUserRole(userId, USER_ROLE.GOOD_UPLOADER);
}
