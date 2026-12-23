import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import sendNotification from '@/services/notification.service';
import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureHighlightStatus,
} from '@/db/queries/pictures';
import { selectHighlightVoteCount } from '@/db/queries/highlightVotes';
import { selectStaffCount } from '@/db/queries/users';

export async function decideHighlight(
  id: number,
  user: SessionUserRow,
  decision: 'highlighted' | 'declined',
) {
  const info = await selectPictureById(id);
  if (!info) return err({ reason: 'PictureNotFound' as const });

  // More than half of staff must have voted, for or against. The admin
  // decides once the turnout is met.
  if (decision === 'highlighted') {
    const votes = await selectHighlightVoteCount(id);
    const totalStaff = await selectStaffCount();
    if (totalStaff === 0 || votes / totalStaff <= 0.5) {
      return err({ reason: 'ThresholdNotMet' as const });
    }
  }

  await updatePictureHighlightStatus(id, decision);

  await sendDiscordMessage({
    type: 'highlight_update',
    pictureId: id,
    status: decision,
    decidedBy: user.username,
  });

  if (decision === 'highlighted') {
    await sendNotification({
      userId: info.userId,
      codename: 'picture_highlighted',
      instance: id,
      text: 'Congrats, your picture has been highlighted!',
      link: `/picture/${id}`,
      picture: {
        storageVersion: info.storageVersion as 1 | 2,
        image: info.image,
      },
      email: {},
    });
  }

  await auditLogger({
    action: 'picture.highlight_decision',
    targetType: 'picture',
    targetId: id,
    actorId: user.id,
    metadata: { authorId: info.userId, decision },
  });

  return ok(undefined);
}
