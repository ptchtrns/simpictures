import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAddonGroupDetails,
  getAddonPictureSummary,
  getAddonRows,
} from '@/services/data/data.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import AddonGroup from '@/components/feature/addonGroup/AddonGroup';
import JsonLd from '@/components/common/JsonLd';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { entryDescription } from '@/lib/utils/entryDescription';
import { labelOf } from '@/lib/utils/entryFormat';
import { ADDON_GROUP_KINDS } from '@/schemas/catalog.schema';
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
  if (!Number.isSafeInteger(id)) return { title: 'Group not found' };

  const [error, group] = await getAddonGroupDetails(id);
  if (error) return { title: 'Group not found' };

  const addonIds = group.addons.map((addon) => addon.id);
  const summary = await getAddonPictureSummary(addonIds);
  const kind = labelOf(ADDON_GROUP_KINDS, group.kind).toLowerCase();
  return pageMetadata({
    title: `${group.name}, Flight Simulator Addons`,
    description: entryDescription(`${group.name}, addon ${kind}`, {
      summary,
      addonCount: addonIds.length,
    }),
    path: `/addon-group/${id}`,
    page: existingPage(
      parsePageParam(await searchParams),
      summary.pictureCount,
    ),
    image: featuredImage(summary),
    index: addonIds.length > 0,
  });
}

const Page = async ({ params, searchParams }: Props) => {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();

  const [[error, group], [, flightsims]] = await Promise.all([
    getAddonGroupDetails(id),
    getFlightsimOptions(),
  ]);
  if (error) notFound();

  const addonIds = group.addons.map((addon) => addon.id);
  const [summary, addons] = await Promise.all([
    getAddonPictureSummary(addonIds),
    getAddonRows(addonIds),
  ]);

  const path = `/addon-group/${id}`;
  return (
    <>
      <JsonLd
        data={breadcrumbData([
          { name: 'Addons by group', path: '/data/addons/groups' },
          { name: group.name, path },
        ])}
      />
      <AddonGroup
        group={group}
        addons={addons}
        summary={summary}
        pictures={loadEntryPictures({
          summary,
          baseFilter: { addonGroupId: id },
          path,
          searchParams,
        })}
        flightsims={flightsims ?? []}
      />
    </>
  );
};

export default Page;
