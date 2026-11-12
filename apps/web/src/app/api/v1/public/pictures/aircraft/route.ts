import { NextRequest } from 'next/server';
import { publicApiData, publicApiError } from '@/lib/utils/publicApiResponse';
import { getPublicAircraftPictures } from '@/services/publicApi/pictures.service';
import { publicAircraftPicturesQuerySchema } from '@/schemas/publicApi.schema';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const query = publicAircraftPicturesQuerySchema.safeParse({
      registration: searchParams.get('registration') ?? undefined,
    });
    if (!query.success) {
      return publicApiError(query.error.issues[0].message, 400);
    }

    const [error, pictures] = await getPublicAircraftPictures(
      query.data.registration,
    );
    if (error) return publicApiError('Service misconfigured', 503);

    return publicApiData(pictures);
  } catch (e) {
    console.error('[/api/v1/public/pictures/aircraft]', e);
    return publicApiError('Unexpected error', 500);
  }
}
