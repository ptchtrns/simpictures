import { NextRequest } from 'next/server';
import { publicApiData, publicApiError } from '@/lib/utils/publicApiResponse';
import { getPublicAirportPictures } from '@/services/publicApi/pictures.service';
import { publicAirportPicturesQuerySchema } from '@/schemas/publicApi.schema';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const query = publicAirportPicturesQuerySchema.safeParse({
      icao: searchParams.get('icao') ?? undefined,
    });
    if (!query.success) {
      return publicApiError(query.error.issues[0].message, 400);
    }

    const [error, pictures] = await getPublicAirportPictures(query.data.icao);
    if (error) return publicApiError('Service misconfigured', 503);

    return publicApiData(pictures);
  } catch (e) {
    console.error('[/api/v1/public/pictures/airports]', e);
    return publicApiError('Unexpected error', 500);
  }
}
