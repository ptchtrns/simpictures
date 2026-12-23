import type { Metadata } from 'next';
import JsonLd from '@/components/common/JsonLd';
import HomePage from '@/components/feature/home/HomePage';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { siteData } from '@/lib/utils/structuredData';

export const metadata: Metadata = pageMetadata({
  title: 'SimPictures, Flight Simulator Screenshots',
  absoluteTitle: true,
  path: '/',
});

const Page = ({
  searchParams,
}: {
  searchParams: Promise<PageSearchParams>;
}) => {
  return (
    <>
      <JsonLd data={siteData()} />
      <HomePage searchParams={searchParams} />
    </>
  );
};

export default Page;
