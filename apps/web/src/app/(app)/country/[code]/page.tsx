import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonRows,
  getCountryDetails,
  getCountryPictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Country from '@/components/feature/country/Country';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription } from '@/lib/utils/entryDescription';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { parsePageParam } from '@/lib/utils/pageParam';
import { breadcrumbData } from '@/lib/utils/structuredData';
import { existingPage } from '@/services/pictures/getPictures.service';
import { loadEntryPictures } from '@/services/pictures/entryPictures.service';

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { code } = await params;
  const [error, country] = await getCountryDetails(code);
  if (error) return { title: 'Country not found' };

  const summary = await getCountryPictureSummary(country.code);
  const addonCount = country.addonIds.length;
  return pageMetadata({
    title: `${country.name} Airports, Airlines and Addons`,
    description: entryDescription(
      `Airports, airlines and scenery of ${country.name} in flight simulators`,
      { summary, addonCount },
    ),
    path: `/country/${country.code}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
    // The airports are the ones with pictures or addons
    index: country.airports.length > 0 || country.airlines.length > 0,
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const { code } = await params;
  const [error, country] = await getCountryDetails(code);
  if (error) notFound();

  const [summary, addons, [, flightsims]] = await Promise.all([
    getCountryPictureSummary(country.code),
    getAddonRows(country.addonIds),
    getFlightsimOptions(),
  ]);

  const path = `/country/${country.code}`;
  return (
    <>
      <JsonLd
        data={breadcrumbData([
          { name: 'Airlines by country', path: '/data/airlines/countries' },
          { name: country.name, path },
        ])}
      />
      <Country
        country={country}
        addons={addons}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { country: country.code },
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
