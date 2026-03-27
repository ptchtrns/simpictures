'server-only';

import { cookies } from 'next/headers';
import pgConnect from '@/lib/db/pgConnect';
import SessionUser from '@/types/SessionUser';

// Function to filter object properties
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

// Function, which checks whether a user is authorised or not
export async function getSessionUser(): Promise<SessionUser | null> {
  // server actions cant return string, return should be chaged
  try {
    const client = await pgConnect();
    const cookieStore = await cookies();
    const userSessionCookie = cookieStore.get('session')?.value;

    // if there is no session cookie and the page requires authorizaion, redirect to denied
    if (!userSessionCookie) return null;

    let activeSession;

    try {
      activeSession = (
        await client.query(
          `
          SELECT 
            users.id,
            users.username,
            users.quick_bio,
            users.email,
            users.created_at,
            users.pfp,
            users.pfp_preview_hash,
            users.pfp_storage_version,
            users.banner,
            users.banner_preview_hash,
            users.banner_storage_version,
            users.status,
            users.changelog_viewed,
            sessions.public_uuid AS public_session_uuid
          FROM sessions
          JOIN users ON users.id = sessions.user_id
          WHERE sessions.uuid = $1
          `,
          [userSessionCookie],
        )
      ).rows[0];
      if (!activeSession) {
        cookieStore.delete('session');
        return null;
      }
    } catch (error) {
      console.log('Check auth ' + error);
      cookieStore.delete('session');
      return null;
    }

    return filterAuthCheck(activeSession);
  } catch (e) {
    console.log('Failed to check auth: ' + e);
    return null;
  }
}
