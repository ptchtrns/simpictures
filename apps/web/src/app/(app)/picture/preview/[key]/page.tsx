import {
  generatePictureUrl,
  getPictureTitle,
  getRatioInfo,
  RatioString,
} from '@simpictures/shared';
import { notFound, redirect } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import PictureCard from '@/components/feature/picture/PictureCard';
import { selectPictureByPreviewUuid } from '@/db/queries/pictures';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';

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
  const picture = await selectPictureByPreviewUuid(key);
  if (picture && picture.isPublished) redirect('/picture/' + picture.id);
  const user = await getSessionUser();
  const isStaff = sessionUserIsStaff(user);
  const isOwner = user?.id === picture?.userId;
  const isRejected = picture?.status === 'rejected';

  if (!picture || (isRejected && !isStaff && !isOwner)) {
    return {
      title: `Picture not found`,
    };
  }
  const pictureRes = (await fetchPictures({ ids: [picture.id], user })).rows[0];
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
      license: pictureRes.usageOutside
        ? 'https://creativecommons.org/licenses/by-nd/4.0/'
        : 'All Rights Reserved',
      type: 'article',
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
  const picture = await selectPictureByPreviewUuid(key);
  if (picture && picture.isPublished) redirect('/picture/' + picture.id);
  const user = await getSessionUser();
  const isStaff = sessionUserIsStaff(user);
  const isOwner = user?.id === picture?.userId;
  const isRejected = picture?.status === 'rejected';

  if (!picture || (isRejected && !isStaff && !isOwner)) {
    return notFound();
  }

  const data = (await fetchPictures({ ids: [picture.id], user })).rows[0];
  return <PictureCard data={data} />;
};

export default Page;
