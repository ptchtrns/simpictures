import 'server-only';

import { cache } from 'react';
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
    quickBio: obj.quickBio,
    email: obj.email,
    createdAt: obj.createdAt,
    pfp: obj.pfp,
    pfpPreviewHash: obj.pfpPreviewHash,
    pfpStorageVersion: obj.pfpStorageVersion,
    banner: obj.banner,
    bannerPreviewHash: obj.bannerPreviewHash,
    bannerStorageVersion: obj.bannerStorageVersion,
    status: obj.status,
    changelogViewed: obj.changelogViewed,
    publicSessionUuid: obj.publicSessionUuid,
  };
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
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
        !activeSession.lastActive ||
        new Date(activeSession.lastActive) < threeHoursAgo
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
});
