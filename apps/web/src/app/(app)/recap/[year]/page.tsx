import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SkeletonElement from '@/components/common/SkeletonElement';
import CommunityRecap from '@/components/feature/recap/CommunityRecap';
import MemberRecap from '@/components/feature/recap/MemberRecap';
import { RECAP_YEARS, recapPath } from '@/lib/constants/recap';
import { formatCount } from '@/lib/utils/entryFormat';
import { featuredImage } from '@/lib/utils/featuredImage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { getCommunityRecap } from '@/services/recap.service';

type Props = { params: Promise<{ year: string }> };

const findYear = (param: string) =>
  RECAP_YEARS.find((year) => String(year) === param);

export const generateStaticParams = () =>
  RECAP_YEARS.map((year) => ({ year: String(year) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const year = findYear((await params).year);
  if (!year) return { title: 'Recap not found' };

  const { totals, pictures } = await getCommunityRecap(year);
  return pageMetadata({
    title: `${year} Recap`,
    description: `${year} on SimPictures: ${formatCount(totals.pictureCount, 'flight simulator screenshot')}, the most flown aircraft and airlines, the most liked pictures and the most active members.`,
    path: recapPath(year),
    image: featuredImage({ featured: pictures[0] ?? null }),
  });
}

const Page = async ({ params }: Props) => {
  const year = findYear((await params).year);
  if (!year) notFound();

  return (
    <div className="flex flex-col gap-4">
      <CommunityRecap year={year} recap={await getCommunityRecap(year)} />
      <section
        id="your-recap"
        aria-label="Your recap"
        className="flex flex-col gap-4 mt-12"
      >
        <Suspense fallback={<SkeletonElement className="h-96" />}>
          <MemberRecap year={year} />
        </Suspense>
      </section>
    </div>
  );
};

export default Page;
