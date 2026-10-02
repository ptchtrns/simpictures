import type { createDb } from '@simpictures/db';
import type { Config } from './config';

export type Db = ReturnType<typeof createDb>;

export interface TaskContext {
  db: Db;
  config: Config;
}

/** A single maintenance step. Logs its own outcome, throws on failure. */
export type Task = (ctx: TaskContext) => Promise<void>;

export interface MaintenanceEvent {
  job: string;
}
