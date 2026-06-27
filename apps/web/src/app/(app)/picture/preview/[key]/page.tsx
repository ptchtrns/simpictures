import {
  getPictureTitle,
  getRatioInfo,
  RatioString,
} from '@simpictures/shared';
import { notFound, redirect } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchFullPictureData } from '@/services/pictures/getPictureData.service';
import PictureCard from '@/components/feature/picture/PictureCard';
import { selectPictureByPreviewUuid } from '@/db/queries/pictures';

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
  const isModerator = user?.status === 'moderator';
  const isOwner = user?.id === picture?.userId;
  const isRejected = picture?.moderationStatus === 'rejected';

  if (!picture || (isRejected && !isModerator && !isOwner)) {
    return {
      title: `Picture not found`,
    };
  }
  const pictureRes = (await fetchFullPictureData([picture.id]))[0];
  return {
    title: `Picture by ${pictureRes.userUsername} (Preview)`,
    description: pictureRes.description,
    openGraph: {
      title: `Picture by ${pictureRes.userUsername} (Preview)`,
      description: pictureRes.description,
      url: `https://simpictures.com/picture/${pictureRes.id}`,
      images: [
        {
          url: `https://d1ikoftgz8tdc3.cloudfront.net/${pictureRes.image}.jpg`,
          type: 'image/jpeg',
          width: getRatioInfo(pictureRes.aspectRatio as RatioString).sizes.full
            .width,
          height: getRatioInfo(pictureRes.aspectRatio as RatioString).sizes.full
            .height,
          title: getPictureTitle({
            category: pictureRes.category,
            subcategory: pictureRes.subcategory,
            locationPrefix: pictureRes.locationPrefix,
            aircraftName: pictureRes.aircraftName,
            locationAirportIcao: pictureRes.locationAirportIcao,
            locationString: pictureRes.locationString,
            flightsimName: pictureRes.flightsimName,
            username: pictureRes.userUsername,
          }),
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

export default async function Page({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const key = (await params).key;
  if (!isValidUUID(key)) return notFound();
  const picture = await selectPictureByPreviewUuid(key);
  if (picture && picture.isPublished) redirect('/picture/' + picture.id);
  const user = await getSessionUser();
  const isModerator = user?.status === 'moderator';
  const isOwner = user?.id === picture?.userId;
  const isRejected = picture?.moderationStatus === 'rejected';

  if (!picture || (isRejected && !isModerator && !isOwner)) {
    return notFound();
  }

  const data = (await fetchFullPictureData([picture.id]))[0];
  return <PictureCard data={data} />;
}
