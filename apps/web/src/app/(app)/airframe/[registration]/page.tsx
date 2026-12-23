import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAirframeDetails,
  getAirframePictureSummary,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import Airframe from '@/components/feature/airframe/Airframe';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ registration: string }>;
}): Promise<Metadata> {
  const { registration } = await params;
  const [error, airframe] = await getAirframeDetails(registration);
  return { title: error ? 'Airframe not found' : airframe.registration };
}

const Page = async ({
  params,
}: {
  params: Promise<{ registration: string }>;
}) => {
  const { registration } = await params;
  const [error, airframe] = await getAirframeDetails(registration);
  if (error) notFound();

  const [summary, [, flightsims]] = await Promise.all([
    getAirframePictureSummary(airframe.key),
    getFlightsimOptions(),
  ]);

  return (
    <Airframe
      airframe={airframe}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
