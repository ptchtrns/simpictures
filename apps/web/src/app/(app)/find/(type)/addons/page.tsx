import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { getDeveloperDetails } from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import { parseIdParam, parseOptionParam } from '@/lib/utils/catalogRequest';
import {
  type FindSearchParams,
  firstParam,
  parseFindQuery,
} from '@/lib/utils/findParams';
import { ADDON_PRICING, ADDON_TYPES } from '@/schemas/catalog.schema';
import FindAddons from '@/components/feature/find/FindAddons';

// Database managers only for now.
const Page = async ({
  searchParams,
}: {
  searchParams: Promise<FindSearchParams>;
}) => {
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const params = await searchParams;
  const developerId = parseIdParam(firstParam(params.developer_id));
  const [[, flightsims], [, developer]] = await Promise.all([
    getFlightsimOptions(),
    developerId !== undefined
      ? getDeveloperDetails(developerId)
      : ([null, null] as const),
  ]);

  return (
    <FindAddons
      filters={{
        q: parseFindQuery(params),
        flightsimId: parseIdParam(firstParam(params.flightsim_id)),
        type: parseOptionParam(ADDON_TYPES, firstParam(params.type)),
        pricing: parseOptionParam(ADDON_PRICING, firstParam(params.pricing)),
        developerId,
      }}
      flightsims={flightsims ?? []}
      developer={developer && { id: developer.id, name: developer.name }}
    />
  );
};

export default Page;
