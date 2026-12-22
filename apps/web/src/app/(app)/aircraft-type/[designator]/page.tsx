import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonRows,
  getAircraftTypeDetails,
  getAircraftTypePictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AircraftType from '@/components/feature/aircraftType/AircraftType';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ designator: string }>;
}): Promise<Metadata> {
  const { designator } = await params;
  const [error, type] = await getAircraftTypeDetails(designator);
  return { title: error ? 'Aircraft type not found' : type.designator };
}

const Page = async ({
  params,
}: {
  params: Promise<{ designator: string }>;
}) => {
  const { designator } = await params;
  const [error, type] = await getAircraftTypeDetails(designator);
  if (error) notFound();

  const [summary, addons, [, flightsims]] = await Promise.all([
    getAircraftTypePictureSummary(type.designator),
    getAddonRows(type.addonIds),
    getFlightsimOptions(),
  ]);

  return (
    <AircraftType
      type={type}
      addons={addons}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
