import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAirlineDetails,
  getAirlinePictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Airline from '@/components/feature/airline/Airline';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription } from '@/lib/utils/entryDescription';
import { airlineCodes } from '@/components/feature/airline/airlineCodes';
import getCountryName from '@/lib/utils/getCountryName';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { parsePageParam } from '@/lib/utils/pageParam';
import { breadcrumbData } from '@/lib/utils/structuredData';
import { existingPage } from '@/services/pictures/getPictures.service';
import { loadEntryPictures } from '@/services/pictures/entryPictures.service';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<PageSearchParams>;
};

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) return { title: 'Airline not found' };

  const [error, airline] = await getAirlineDetails(id);
  if (error) return { title: 'Airline not found' };

  const summary = await getAirlinePictureSummary(id);
  const codes = airlineCodes(airline).filter(
    ({ status }) => status === 'current',
  );
  const icao = codes.find(({ kind }) => kind === 'ICAO')?.code;
  const iata = codes.find(({ kind }) => kind === 'IATA')?.code;
  const shownCodes = [icao, iata].filter(Boolean).join(', ');
  const name = `${airline.name}${shownCodes && ` (${shownCodes})`}`;
  const country = airline.country && getCountryName(airline.country);
  return pageMetadata({
    title: `${name} Flight Simulator Screenshots`,
    description: entryDescription(
      `${name}${country ? `, airline from ${country}` : ''}`,
      { summary },
    ),
    path: `/airline/${id}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
    index: summary.pictureCount > 0,
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [[error, airline], summary, [, flightsims]] = await Promise.all([
    getAirlineDetails(id),
    getAirlinePictureSummary(id),
    getFlightsimOptions(),
  ]);
  if (error) notFound();

  const path = `/airline/${id}`;
  return (
    <>
      <JsonLd
        data={breadcrumbData([
          { name: 'Airlines', path: '/data/airlines' },
          { name: airline.name, path },
        ])}
      />
      <Airline
        airline={airline}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { airlineIds: [id] },
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
