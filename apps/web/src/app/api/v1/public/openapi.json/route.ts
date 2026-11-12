import { buildPublicApiSpec } from '@/services/publicApi/openapi.service';

// Reads nothing from the request, so it is prerendered at build time
export async function GET() {
  return Response.json(buildPublicApiSpec(), {
    headers: { 'Access-Control-Allow-Origin': '*' },
  });
}
