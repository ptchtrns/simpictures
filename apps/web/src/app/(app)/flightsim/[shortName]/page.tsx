import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getFlightsimDetails,
  getFlightsimPictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Flightsim from '@/components/feature/flightsim/Flightsim';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription, entryTopics } from '@/lib/utils/entryDescription';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { parsePageParam } from '@/lib/utils/pageParam';
import { breadcrumbData } from '@/lib/utils/structuredData';
import { existingPage } from '@/services/pictures/getPictures.service';
import { loadEntryPictures } from '@/services/pictures/entryPictures.service';

type Props = {
  params: Promise<{ shortName: string }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { shortName } = await params;
  const [error, flightsim] = await getFlightsimDetails(shortName);
  if (error) return { title: 'Flight simulator not found' };

  const summary = await getFlightsimPictureSummary(flightsim.id);
  const { name, developerName, addonCount } = flightsim;
  return pageMetadata({
    title: `${name} ${entryTopics({ summary, addonCount })}`.trim(),
    description: entryDescription(`${name} by ${developerName}`, {
      summary,
      addonCount,
    }),
    path: `/flightsim/${flightsim.shortName}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const { shortName } = await params;
  const [error, flightsim] = await getFlightsimDetails(shortName);
  if (error) notFound();

  const [summary, [, flightsims]] = await Promise.all([
    getFlightsimPictureSummary(flightsim.id),
    getFlightsimOptions(),
  ]);

  const path = `/flightsim/${flightsim.shortName}`;
  return (
    <>
      <JsonLd data={breadcrumbData([{ name: flightsim.name, path }])} />
      <Flightsim
        flightsim={flightsim}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { flightsimIds: [flightsim.id] },
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
