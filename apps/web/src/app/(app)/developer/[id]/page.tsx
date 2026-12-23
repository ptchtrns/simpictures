import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonPictureSummary,
  getDeveloperAddonRows,
  getDeveloperDetails,
} from '@/services/data/data.service';
import Developer from '@/components/feature/developer/Developer';
import JsonLd from '@/components/common/JsonLd';
import { entryDescription } from '@/lib/utils/entryDescription';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { breadcrumbData } from '@/lib/utils/structuredData';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) return { title: 'Developer not found' };

  const [error, developer] = await getDeveloperDetails(id);
  if (error) return { title: 'Developer not found' };

  const summary = await getAddonPictureSummary(
    developer.addons.map((addon) => addon.id),
  );
  const addonCount = developer.addons.length;
  const makesFlightsims = developer.flightsims.length > 0;
  return pageMetadata({
    title:
      addonCount === 0 && makesFlightsims
        ? `${developer.name}, Flight Simulator Developer`
        : `${developer.name} Flight Simulator Addons`,
    description: entryDescription(
      makesFlightsims
        ? `${developer.name}, developer of ${developer.flightsims.map(({ name }) => name).join(', ')}`
        : `${developer.name}, developer of flight simulator addons`,
      { summary, addonCount },
    ),
    path: `/developer/${id}`,
    image: featuredImage(summary),
    index: addonCount > 0 || makesFlightsims,
  });
}

const Page = async ({ params }: Props) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [error, developer] = await getDeveloperDetails(id);
  if (error) notFound();

  const [summary, addons] = await Promise.all([
    getAddonPictureSummary(developer.addons.map((addon) => addon.id)),
    getDeveloperAddonRows(developer.addons),
  ]);

  return (
    <>
      <JsonLd
        data={breadcrumbData([
          { name: 'Addons by developer', path: '/data/addons/developers' },
          { name: developer.name, path: `/developer/${id}` },
        ])}
      />
      <Developer developer={developer} addons={addons} summary={summary} />
    </>
  );
};

export default Page;
