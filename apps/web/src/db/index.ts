import { attachDatabasePool } from '@vercel/functions';
import { createDb } from '@simpictures/db';
import { getConfig } from '@/lib/config';

const [configError, config] = getConfig();
if (configError) throw new Error('Missing config');

/*
 * Every function instance has its own pool, and all of them share the
 * connection limit of the database. Fails after the timeout instead of
 * waiting for a connection until the request ends.
 */
export const db = createDb(config.DATABASE_URL, {
  max: 3,
  idleTimeoutMillis: 5000,
  connectionTimeoutMillis: 10000,
});

// Closes idle connections before the instance is suspended
attachDatabasePool(db.$client);
