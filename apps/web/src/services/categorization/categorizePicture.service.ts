import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { ok, err } from '@/lib/utils/result';
import type { CategorizePicturePayload } from '@/schemas/pictureMisc.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureForCategorization,
  updatePictureCategory,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

/*
 * A staff member may only write the pair on the picture the tool handed them,
 * so a picture id reached any other way is refused. This keeps the tool from
 * doubling as a way to rewrite the category of an arbitrary published picture,
 * which is the screener edit form's job.
 */
export async function categorizePicture(
  payload: CategorizePicturePayload,
  user: SessionUserRow,
) {
  const { picture, category, subcategory } = payload;

  const pictureObject = await selectPictureForCategorization(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  if (pictureObject.categorizationResponsible !== user.id)
    return err({ reason: 'NotAssigned' as const });
  if (pictureObject.category && pictureObject.subcategory)
    return err({ reason: 'AlreadyCategorized' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await updatePictureCategory(picture, {
    category,
    subcategory,
    categorizationResponsible: user.id,
  });

  await auditLogger({
    action: 'picture.categorize',
    targetType: 'picture',
    targetId: picture,
    actorId: user.id,
    metadata: {
      authorId: pictureObject.userId,
      authorUsername: authorObject?.username,
      previewUuid: pictureObject.previewUuid,
    },
  });

  return ok(undefined);
}
