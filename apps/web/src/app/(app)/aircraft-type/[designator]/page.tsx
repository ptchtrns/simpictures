import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonRows,
  getAircraftTypeDetails,
  getAircraftTypePictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AircraftType from '@/components/feature/aircraftType/AircraftType';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription, entryTopics } from '@/lib/utils/entryDescription';
import { aircraftTypeName } from '@/lib/utils/aircraftTypeName';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { parsePageParam } from '@/lib/utils/pageParam';
import { breadcrumbData } from '@/lib/utils/structuredData';
import { existingPage } from '@/services/pictures/getPictures.service';
import { loadEntryPictures } from '@/services/pictures/entryPictures.service';

type Props = {
  params: Promise<{ designator: string }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { designator } = await params;
  const [error, type] = await getAircraftTypeDetails(designator);
  if (error) return { title: 'Aircraft type not found' };

  const summary = await getAircraftTypePictureSummary(type.designator);
  const addonCount = type.addonIds.length;
  const modelName = aircraftTypeName(type.designator, type.models);
  const name = modelName
    ? `${modelName} (${type.designator})`
    : type.designator;
  return pageMetadata({
    title: `${name} ${entryTopics({ summary, addonCount })}`.trim(),
    description: entryDescription(`${name} in flight simulators`, {
      summary,
      addonCount,
    }),
    path: `/aircraft-type/${type.designator}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
    index: summary.pictureCount > 0 || addonCount > 0,
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const { designator } = await params;
  const [error, type] = await getAircraftTypeDetails(designator);
  if (error) notFound();

  const [summary, addons, [, flightsims]] = await Promise.all([
    getAircraftTypePictureSummary(type.designator),
    getAddonRows(type.addonIds),
    getFlightsimOptions(),
  ]);

  const path = `/aircraft-type/${type.designator}`;
  return (
    <>
      <JsonLd
        data={breadcrumbData([
          { name: 'Addons by aircraft', path: '/data/addons/aircraft' },
          { name: type.designator, path },
        ])}
      />
      <AircraftType
        type={type}
        addons={addons}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { aircraftTypeDesignators: [type.designator] },
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
