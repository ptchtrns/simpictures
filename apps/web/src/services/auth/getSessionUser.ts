import 'server-only';

import { cookies } from 'next/headers';
import SessionUser from '@/types/SessionUser';
import {
  selectSessionWithUser,
  updateSessionLastActive,
} from '@/db/queries/sessions';

function filterAuthCheck<T extends SessionUser>(obj: T): SessionUser {
  return {
    id: obj.id,
    username: obj.username,
    quick_bio: obj.quick_bio,
    email: obj.email,
    created_at: obj.created_at,
    pfp: obj.pfp,
    pfp_preview_hash: obj.pfp_preview_hash,
    pfp_storage_version: obj.pfp_storage_version,
    banner: obj.banner,
    banner_preview_hash: obj.banner_preview_hash,
    banner_storage_version: obj.banner_storage_version,
    status: obj.status,
    changelog_viewed: obj.changelog_viewed,
    public_session_uuid: obj.public_session_uuid,
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const userSessionCookie = cookieStore.get('session')?.value;

    if (!userSessionCookie) return null;

    let activeSession;

    try {
      activeSession = await selectSessionWithUser(userSessionCookie);
      if (!activeSession) {
        cookieStore.delete('session');
        return null;
      }

      const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
      if (
        !activeSession.last_active ||
        new Date(activeSession.last_active) < threeHoursAgo
      ) {
        await updateSessionLastActive(userSessionCookie);
      }
    } catch (error) {
      console.log('Check auth ' + error);
      cookieStore.delete('session');
      return null;
    }

    return filterAuthCheck(activeSession as unknown as SessionUser);
  } catch (e) {
    console.log('Failed to check auth: ' + e);
    return null;
  }
}
