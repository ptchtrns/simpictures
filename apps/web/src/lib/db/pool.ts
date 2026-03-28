import 'server-only';

import { Pool, types } from 'pg';

types.setTypeParser(20, (val) => parseInt(val, 10));

// PostgreSQL connection string
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error(
    'Please define the DATABASE_URL environment variable inside .env.local',
  );
}

const pool = new Pool({
  connectionString: DATABASE_URL,
});

export default pool;
