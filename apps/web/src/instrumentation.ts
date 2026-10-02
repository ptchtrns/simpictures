export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { configSchema, INTEGRATIONS, isIntegrationConfigured } =
      await import('@/lib/config.schema');
    const result = configSchema.safeParse(process.env);
    if (!result.success) {
      const missing = result.error.issues.map((i) => i.path[0]).join(', ');
      throw new Error(
        `Server config validation failed — missing or invalid: ${missing}`,
      );
    }

    // Only reachable in development, elsewhere the schema requires them all.
    const disabled = Object.entries(INTEGRATIONS)
      .filter(
        ([name]) =>
          !isIntegrationConfigured(
            result.data,
            name as keyof typeof INTEGRATIONS,
          ),
      )
      .map(([, { label, keys }]) => `  - ${label}: ${keys.join(', ')}`);
    if (disabled.length > 0) {
      console.warn(
        `Integrations without credentials are disabled:\n${disabled.join('\n')}`,
      );
    }
  }
}
