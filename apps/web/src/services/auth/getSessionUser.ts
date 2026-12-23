import 'server-only';

import { cookies } from 'next/headers';
import {
  selectSessionWithUser,
  updateSessionLastActive,
  type SessionUserRow,
} from '@/db/queries/sessions';
import { cache } from 'react';
import { connection } from 'next/server';
import { hashSessionToken } from '@/lib/utils/sessionToken';

function filterAuthCheck<T extends SessionUserRow>(obj: T): SessionUserRow {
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
    roles: obj.roles,
    hasTwoFactor: obj.hasTwoFactor,
    changelogViewed: obj.changelogViewed,
    publicSessionUuid: obj.publicSessionUuid,
  };
}

export const getSessionUser = cache(
  async (): Promise<SessionUserRow | null> => {
    await connection();
    const cookieStore = await cookies();
    const userSessionCookie = cookieStore.get('session')?.value;

    if (!userSessionCookie) return null;

    try {
      const tokenHash = hashSessionToken(userSessionCookie);
      const activeSession = await selectSessionWithUser(tokenHash);
      if (!activeSession) {
        cookieStore.delete('session');
        return null;
      }

      const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
      if (
        !activeSession.lastActive ||
        new Date(activeSession.lastActive) < threeHoursAgo
      ) {
        await updateSessionLastActive(tokenHash);
      }

      return filterAuthCheck(activeSession);
    } catch (error) {
      console.log('Failed to check auth: ' + error);
      return null;
    }
  },
);
