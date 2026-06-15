import { configSchema } from '../src/lib/config.schema.ts';

const result = configSchema.safeParse(process.env);
if (!result.success) {
  const missing = result.error.issues.map((i) => i.path[0]).join(', ');
  console.error(`Config check failed — missing or invalid: ${missing}`);
  process.exit(1);
}

console.log('Config check passed.');
