import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAirframeDetails,
  getAirframePictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Airframe from '@/components/feature/airframe/Airframe';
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
  params: Promise<{ registration: string }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { registration } = await params;
  const [error, airframe] = await getAirframeDetails(registration);
  if (error) return { title: 'Airframe not found' };

  const summary = await getAirframePictureSummary(airframe.key);
  const name = [
    airframe.registration,
    [airframe.airlines[0]?.name, airframe.designators[0]]
      .filter(Boolean)
      .join(' '),
  ]
    .filter(Boolean)
    .join(', ');
  return pageMetadata({
    title: `${name} Screenshots`,
    description: entryDescription(name, { summary }),
    path: `/airframe/${airframe.key}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const { registration } = await params;
  const [error, airframe] = await getAirframeDetails(registration);
  if (error) notFound();

  const [summary, [, flightsims]] = await Promise.all([
    getAirframePictureSummary(airframe.key),
    getFlightsimOptions(),
  ]);

  const path = `/airframe/${airframe.key}`;
  return (
    <>
      <JsonLd data={breadcrumbData([{ name: airframe.registration, path }])} />
      <Airframe
        airframe={airframe}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { aircraftRegistration: airframe.key },
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
