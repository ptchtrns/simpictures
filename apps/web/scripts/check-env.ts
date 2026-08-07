import { existsSync } from 'node:fs';
import path from 'node:path';
import { configSchema } from '../src/lib/config.schema';

const envPath = path.resolve(__dirname, '../.env');
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const result = configSchema.safeParse(process.env);
if (!result.success) {
  const missing = result.error.issues.map((i) => i.path[0]).join(', ');
  console.error(`Config check failed — missing or invalid: ${missing}`);
  process.exit(1);
}

console.log('Config check passed.');
