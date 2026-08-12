import 'server-only';

import auditLogger from '@/services/auditLogger.service';
import { sendDiscordMessage } from '@/services/discordSqs.service';
import { getConfig } from '@/lib/config';
import { ok, err } from '@/lib/utils/result';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';
import type { EditSubmissionPayload } from '@/schemas/pictureScreener.schema';
import type { SessionUserRow } from '@/db/queries/sessions';
import {
  selectPictureById,
  updatePictureEditSubmission,
  deleteAddonPictureRelations,
  insertAddonPictureId,
  insertPictureScreening,
  selectIsEscalated,
  selectHasUnresolvedCustomFields,
} from '@/db/queries/pictures';
import { selectMember } from '@/db/queries/users';

export default async function editSubmission(
  payload: EditSubmissionPayload,
  user: SessionUserRow,
) {
  const [configError] = getConfig();
  if (configError) return err({ reason: 'Config' as const });

  const {
    picture,
    aircraft,
    aircraftReg,
    airline,
    departure,
    arrival,
    flightNumber,
    callsign,
    blockTime,
    category,
    subcategory,
    locationAirport,
    customLocation,
    addons,
    description,
    screenerNotes,
  } = payload;

  const pictureObject = await selectPictureById(picture);
  if (!pictureObject) return err({ reason: 'PictureNotFound' as const });
  // Save only exists to resolve uploader-typed aircraft/airline/addon text —
  // normal and escalated screening go through accept/reject/escalate/skip.
  if (!(await selectHasUnresolvedCustomFields(picture)))
    return err({ reason: 'NotCustomFieldQueue' as const });
  // A screener can reach an escalated picture by id without going through the
  // admin-only pull, so the route guard alone is not enough.
  if ((await selectIsEscalated(picture)) && !sessionUserIsAdmin(user))
    return err({ reason: 'EscalatedAdminOnly' as const });

  const authorObject = await selectMember({ id: pictureObject.userId });

  await insertPictureScreening(
    picture,
    user.id,
    'edit',
    null,
    screenerNotes ?? '',
    false,
  );

  await updatePictureEditSubmission(picture, {
    screeningResponsible: null,
    description: description ?? '',
    callsign: callsign ?? null,
    flightNumber: flightNumber ?? null,
    category: category,
    subcategory: subcategory,
    locationString: customLocation ?? null,
    locationAirportId: locationAirport ?? null,
    flightTime: blockTime ? parseInt(blockTime as string, 10) : null,
    airlineId: airline ?? null,
    airlineString: null,
    departureAirportId: departure ?? null,
    arrivalAirportId: arrival ?? null,
    aircraftId: aircraft ?? null,
    aircraftString: null,
    aircraftRegistration: aircraftReg ?? null,
  });

  await deleteAddonPictureRelations(picture);
  for (const addon of addons) {
    await insertAddonPictureId(picture, addon);
  }

  // Resolving the custom fields moves the picture out of the custom-field
  // queue, so the queue embed needs to catch up.
  await sendDiscordMessage({ type: 'queue_update', pictureId: picture });

  await auditLogger({
    action: 'picture.edit',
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
