import {
  generatePictureUrl,
  getPictureTitle,
  getRatioInfo,
  RatioString,
} from '@simpictures/shared';
import { notFound, redirect } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchPictureByPreviewUuid } from '@/services/pictures/getPictures.service';
import PicturePage from '@/components/feature/picture/PicturePage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const key = (await params).key;
  if (!isValidUUID(key))
    return {
      title: `Picture not found`,
    };
  const user = await getSessionUser();
  const pictureRes = await fetchPictureByPreviewUuid(key, user);
  if (!pictureRes)
    return {
      title: `Picture not found`,
    };
  if (pictureRes.status === 'accepted') redirect('/picture/' + pictureRes.id);

  return {
    title: `Picture by ${pictureRes.userUsername} (Preview)`,
    description: pictureRes.description,
    openGraph: {
      title: `Picture by ${pictureRes.userUsername} (Preview)`,
      description: pictureRes.description,
      url: `https://simpictures.com/picture/${pictureRes.id}`,
      images: [
        {
          url: generatePictureUrl(
            pictureRes.storageVersion,
            pictureRes.image,
            'full',
          ),
          type: 'image/jpeg',
          width: getRatioInfo(pictureRes.aspectRatio as RatioString).sizes.full
            .width,
          height: getRatioInfo(pictureRes.aspectRatio as RatioString).sizes.full
            .height,
          title: getPictureTitle(
            { ...pictureRes, username: pictureRes.userUsername },
            { seo: true },
          ),
        },
      ],
      siteName: 'SimPictures',
      locale: 'en_US',
      license: pictureRes.license,
    },
    article: {
      publishedTime: pictureRes.createdAt,
      author: pictureRes.userUsername,
    },
  };
}

const Page = async ({ params }: { params: Promise<{ key: string }> }) => {
  const key = (await params).key;
  if (!isValidUUID(key)) return notFound();

  const user = await getSessionUser();
  const data = await fetchPictureByPreviewUuid(key, user);
  if (!data) return notFound();
  if (data.status === 'accepted') redirect('/picture/' + data.id);

  return <PicturePage initialData={data} />;
};

export default Page;
