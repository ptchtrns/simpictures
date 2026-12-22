import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAirlineDetails,
  getAirlinePictureSummary,
} from '@/services/data/data.service';
import Airline from '@/components/feature/airline/Airline';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) return { title: 'Airline not found' };

  const [error, airline] = await getAirlineDetails(id);
  return { title: error ? 'Airline not found' : airline.name };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [[error, airline], summary, [, flightsims]] = await Promise.all([
    getAirlineDetails(id),
    getAirlinePictureSummary(id),
    getFlightsimOptions(),
  ]);
  if (error) notFound();

  return (
    <Airline
      airline={airline}
      summary={summary}
      flightsims={flightsims ?? []}
    />
  );
};

export default Page;
