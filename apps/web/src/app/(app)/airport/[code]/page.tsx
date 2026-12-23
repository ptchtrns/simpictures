import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonRows,
  getAirportDetails,
  getAirportPictureSummary,
} from '@/services/data/data.service';
import { getMetar } from '@/services/data/metar.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Airport from '@/components/feature/airport/Airport';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription, entryTopics } from '@/lib/utils/entryDescription';
import getCountryName from '@/lib/utils/getCountryName';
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

// Airports are also found by their ident or IATA code
const airportPath = ({
  gpsCode,
  ident,
}: {
  gpsCode: string | null;
  ident: string;
}) => `/airport/${gpsCode ?? ident}`;

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { code } = await params;
  const [error, airport] = await getAirportDetails(code);
  if (error) return { title: 'Airport not found' };

  const summary = await getAirportPictureSummary(airport.id);
  const addonCount = airport.addonIds.length;
  const codes = [airport.gpsCode ?? airport.ident, airport.iataCode]
    .filter(Boolean)
    .join(', ');
  const name = `${airport.name} (${codes})`;
  const place = [
    airport.municipality,
    airport.isoCountry && getCountryName(airport.isoCountry),
  ]
    .filter(Boolean)
    .join(', ');
  return pageMetadata({
    title: `${name} ${entryTopics({ summary, addonCount })}`.trim(),
    description: entryDescription(`${name}${place && ` in ${place}`}`, {
      summary,
      addonCount,
    }),
    path: airportPath(airport),
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
    index: summary.pictureCount > 0 || addonCount > 0,
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const { code } = await params;
  const [error, airport] = await getAirportDetails(code);
  if (error) notFound();

  // Only ICAO stations report METARs
  const icao = [airport.gpsCode, airport.ident].find((code) =>
    /^[A-Z]{4}$/.test(code ?? ''),
  );
  const [summary, addons, [, flightsims], [, metar]] = await Promise.all([
    getAirportPictureSummary(airport.id),
    getAddonRows(airport.addonIds),
    getFlightsimOptions(),
    icao && airport.type !== 'closed' ? getMetar(icao) : [null, null],
  ]);

  const path = airportPath(airport);
  const country = airport.isoCountry && {
    name: getCountryName(airport.isoCountry),
    path: `/country/${airport.isoCountry}`,
  };
  return (
    <>
      <JsonLd
        data={breadcrumbData([
          ...(country ? [country] : []),
          { name: airport.name, path },
        ])}
      />
      <Airport
        airport={airport}
        addons={addons}
        metar={metar}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { airportId: airport.id },
          impliedFilters: ['locationAirportIcaos'],
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
