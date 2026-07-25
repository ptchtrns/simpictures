import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import sendNotification from '@/services/notification.service';
import { generatePictureUrl } from '@simpictures/shared';
import { ok, err } from '@/lib/utils/result';
import type SessionUser from '@/types/SessionUser';
import {
  selectPictureById,
  updatePictureHighlightStatus,
} from '@/db/queries/pictures';
import { selectHighlightVoteForCount } from '@/db/queries/highlightVotes';
import { selectModeratorCount } from '@/db/queries/users';

export async function decideHighlight(
  id: number,
  user: SessionUser,
  decision: 'highlighted' | 'declined',
) {
  const info = await selectPictureById(id);
  if (!info) return err({ reason: 'PictureNotFound' as const });

  if (decision === 'highlighted') {
    const votesFor = await selectHighlightVoteForCount(id);
    const totalModerators = await selectModeratorCount();
    if (totalModerators === 0 || votesFor / totalModerators <= 0.5) {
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
      data: {
        panel: {
          text: 'Congrats, your picture has been highlighted!',
          link: `/picture/${id}`,
          imageUrl: generatePictureUrl(
            info.storageVersion as 1 | 2,
            info.image,
            'full',
          ),
        },
        email: {
          imageUrl: generatePictureUrl(
            info.storageVersion as 1 | 2,
            info.image,
            'small',
          ),
          pictureUrl: `https://simpictures.com/picture/${id}`,
        },
      },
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
