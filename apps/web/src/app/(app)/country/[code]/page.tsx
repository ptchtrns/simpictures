import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonRows,
  getCountryDetails,
  getCountryPictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Country from '@/components/feature/country/Country';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const [error, country] = await getCountryDetails(code);
  return { title: error ? 'Country not found' : country.name };
}

const Page = async ({ params }: { params: Promise<{ code: string }> }) => {
  const { code } = await params;
  const [error, country] = await getCountryDetails(code);
  if (error) notFound();

  const [summary, addons, [, flightsims]] = await Promise.all([
    getCountryPictureSummary(country.code),
    getAddonRows(country.addonIds),
    getFlightsimOptions(),
  ]);

  return (
    <Country
      country={country}
      addons={addons}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
