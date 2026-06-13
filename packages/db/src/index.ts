import { drizzle } from 'drizzle-orm/node-postgres';
import { relations } from './relations';

export * from './schema';
export { relations };

export function createDb(url: string) {
  return drizzle(url, { relations });
}
