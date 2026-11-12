import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/response';

// Anyone may call the public API from the browser, no credentials are involved.
const CORS_HEADERS = { 'Access-Control-Allow-Origin': '*' };

// Responses don't depend on the caller, so the CDN serves repeats.
const CACHE_HEADERS = {
  'Cache-Control':
    'public, max-age=60, s-maxage=300, stale-while-revalidate=600',
};

export function publicApiData(data: unknown) {
  return NextResponse.json({ data } satisfies ApiResponse, {
    headers: { ...CORS_HEADERS, ...CACHE_HEADERS },
  });
}

export function publicApiError(message: string, status: number) {
  return NextResponse.json({ message } satisfies ApiResponse, {
    status,
    headers: CORS_HEADERS,
  });
}
