import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import { relations } from './relations';

export * from './schema';
export { relations };

export function createDb(
  url: string,
  poolConfig?: Omit<PoolConfig, 'connectionString'>,
) {
  const pool = new Pool({ ...poolConfig, connectionString: url });
  // Without a listener, an idle connection dropped by the server ends the process
  pool.on('error', (error) => console.error('Idle database client:', error));
  return drizzle({ client: pool, relations });
}
