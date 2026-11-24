import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsDatabaseManager } from '@/lib/utils/authPredicates';
import {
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
  // Database managers only for now
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user))
    return { title: 'Aircraft type not found' };

  const [error, type] = await getAircraftTypeDetails(designator);
  return { title: error ? 'Aircraft type not found' : type.designator };
}

const Page = async ({
  params,
}: {
  params: Promise<{ designator: string }>;
}) => {
  const { designator } = await params;
  // Database managers only for now, others get a 404
  const user = await getSessionUser();
  if (!sessionUserIsDatabaseManager(user)) notFound();

  const [error, type] = await getAircraftTypeDetails(designator);
  if (error) notFound();

  const [summary, [, flightsims]] = await Promise.all([
    getAircraftTypePictureSummary(type.designator),
    getFlightsimOptions(),
  ]);

  return (
    <AircraftType type={type} summary={summary} flightsims={flightsims ?? []} />
  );
};

export default Page;
