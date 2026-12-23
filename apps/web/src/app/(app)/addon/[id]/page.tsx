import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonDetails,
  getAddonPictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import { existingPage } from '@/services/pictures/getPictures.service';
import { loadEntryPictures } from '@/services/pictures/entryPictures.service';
import Addon from '@/components/feature/addon/Addon';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription } from '@/lib/utils/entryDescription';
import { labelOf } from '@/lib/utils/entryFormat';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { parsePageParam } from '@/lib/utils/pageParam';
import { breadcrumbData } from '@/lib/utils/structuredData';
import { ADDON_TYPES } from '@/schemas/catalog.schema';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) return { title: 'Addon not found' };

  const [error, addon] = await getAddonDetails(id);
  if (error) return { title: 'Addon not found' };

  const summary = await getAddonPictureSummary([id]);
  const labels = [addon.simLabel, addon.versionLabel].filter(Boolean);
  const name = `${addon.displayName}${labels.length > 0 ? ` (${labels.join(', ')})` : ''}`;
  const flightsims = addon.flightsims.map(({ name }) => name).join(', ');
  const type = addon.types[0] && labelOf(ADDON_TYPES, addon.types[0]);
  return pageMetadata({
    title:
      addon.flightsims.length === 1
        ? `${name} for ${flightsims}`
        : `${name}, Flight Simulator Addon`,
    description: entryDescription(
      [
        name,
        type && `${type.toLowerCase()} addon`,
        flightsims && `for ${flightsims}`,
      ]
        .filter(Boolean)
        .join(', '),
      { summary },
    ),
    path: `/addon/${id}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [[error, addon], summary, [, flightsims]] = await Promise.all([
    getAddonDetails(id),
    getAddonPictureSummary([id]),
    getFlightsimOptions(),
  ]);
  if (error) notFound();

  const path = `/addon/${id}`;
  return (
    <>
      <JsonLd
        data={breadcrumbData([
          { name: 'Addons', path: '/data/addons' },
          { name: addon.displayName, path },
        ])}
      />
      <Addon
        addon={addon}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { addonId: id },
          // The addon fixes its aircraft types.
          impliedFilters: ['aircraftTypeDesignators'],
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
