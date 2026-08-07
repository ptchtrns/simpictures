export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { configSchema } = await import('@/lib/config.schema');
    const result = configSchema.safeParse(process.env);
    if (!result.success) {
      const missing = result.error.issues.map((i) => i.path[0]).join(', ');
      throw new Error(
        `Server config validation failed — missing or invalid: ${missing}`,
      );
    }
  }
}
