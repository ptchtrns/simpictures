import { config } from '../config';

async function request<T>(path: string, init?: RequestInit): Promise<T | null> {
  const res = await fetch(`${config.websiteBaseUrl}${path}`, {
    ...init,
    headers: {
      'x-api-key': config.websiteApiKey,
      'content-type': 'application/json',
      ...init?.headers,
    },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(
      `Website API request failed: ${init?.method ?? 'GET'} ${path} -> ${res.status}`,
    );
  }

  const body = (await res.json()) as { data?: T };
  return body.data ?? null;
}

export function apiGet<T>(path: string): Promise<T | null> {
  return request<T>(path);
}

export function apiPost<T = undefined>(
  path: string,
  payload: unknown,
): Promise<T | null> {
  return request<T>(path, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
