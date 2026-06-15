import { createDb } from '@simpictures/db';
import { getConfig } from '@/lib/config';

const [configError, config] = getConfig();
if (configError) throw new Error('Missing config');

export const db = createDb(config.DATABASE_URL);
