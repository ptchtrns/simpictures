import type { IngestPayload } from './types';
import { getConfig, getBaseApiUrl } from './config';

export async function notifyIngest(
  payload: IngestPayload,
  environment: string,
): Promise<void> {
  const config = await getConfig();
  const res = await fetch(
    `${getBaseApiUrl(environment, config)}/moderation/gdpr-export/ingest`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': config.ingestKey,
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(
      `Ingest POST failed: ${res.status} ${JSON.stringify(data)}`,
    );
  }
}
