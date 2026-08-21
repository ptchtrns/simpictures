/**
 * Precise timestamps for log-like UI (audit log, screening history).
 * Always UTC, so a server-rendered value matches the one the client renders.
 */
export function displayTimestamp(date: Date) {
  const pad = (value: number) => value.toString().padStart(2, '0');

  const day = `${date.getUTCFullYear()}.${pad(date.getUTCMonth() + 1)}.${pad(date.getUTCDate())}`;
  const time = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;

  return `${day} ${time}`;
}
