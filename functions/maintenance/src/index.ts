import { createDb } from '@simpictures/db';
import { getConfig } from './config';
import { backupDatabase } from './tasks/dbBackup';
import { deleteStaleSessions } from './tasks/sessions';
import { deleteExpiredAuthChallenges } from './tasks/authChallenges';
import { purgeRejectedPictures } from './tasks/rejectedPictures';
import type { MaintenanceEvent, Task } from './types';

/*
 * Every scheduled job lives here. The caller picks one with `{ "job": ... }`:
 *   hourly  EventBridge Scheduler, every hour
 *   backup  EventBridge Scheduler at 00:00 and 12:00 UTC, and db-migrate.yml
 *           before every migration
 *
 * Tasks within a job run independently: one failing does not stop the
 * others, but the invocation still fails so it shows up in the Lambda error
 * metrics. Hourly tasks work off the current state, so a failed run is caught
 * up by the next one.
 */
const JOBS: Record<string, Record<string, Task>> = {
  hourly: {
    staleSessions: deleteStaleSessions,
    expiredAuthChallenges: deleteExpiredAuthChallenges,
    rejectedPictures: purgeRejectedPictures,
  },
  backup: {
    dbBackup: backupDatabase,
  },
};

export const handler = async (event: MaintenanceEvent): Promise<void> => {
  const tasks = JOBS[event?.job];
  if (!tasks) {
    throw new Error(
      `Unknown job ${JSON.stringify(event?.job)}, expected one of: ${Object.keys(JOBS).join(', ')}`,
    );
  }

  const config = await getConfig();
  const db = createDb(config.databaseUrl);

  const failed: string[] = [];
  try {
    for (const [name, run] of Object.entries(tasks)) {
      try {
        await run({ db, config });
      } catch (error) {
        console.error(`${name} failed:`, error);
        failed.push(name);
      }
    }
  } finally {
    await db.$client.end();
  }

  if (failed.length > 0) {
    throw new Error(`Maintenance tasks failed: ${failed.join(', ')}`);
  }
};
