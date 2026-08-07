import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  selectPictureIsHighlighted,
} from '@/db/queries/pictures';
import {
  selectHighlightVoteByUser,
  insertHighlightVote,
} from '@/db/queries/highlightVotes';

export async function castHighlightVote(
  id: number,
  user: SessionUserRow,
  vote: 'for' | 'against',
  message: string | null,
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const info = await selectPictureById(id);
  if (!info) return err({ reason: 'PictureNotFound' as const });

  if (info.userId === user.id) {
    return err({ reason: 'IsAuthor' as const });
  }

  if (await selectPictureIsHighlighted(id)) {
    return err({ reason: 'AlreadyHighlighted' as const });
  }

  if (await selectHighlightVoteByUser(id, user.id)) {
    return err({ reason: 'AlreadyVoted' as const });
  }

  await insertHighlightVote(id, user.id, vote, message);

  if (!info.discordHighlightThreadUrl) {
    await sendDiscordMessage({ type: 'highlight_create', pictureId: id });
  }

  await auditLogger({
    action: 'picture.highlight_vote',
    targetType: 'picture',
    targetId: id,
    actorId: user.id,
    metadata: { authorId: info.userId, vote },
  });

  return ok(undefined);
}
