import { createDb } from '@simpictures/db';

export const db = createDb(process.env.DATABASE_URL!);
