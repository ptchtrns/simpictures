import { getRatioInfo, RatioString } from '@simpictures/shared';
import { convertLocationPrefix } from '@simpictures/shared';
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
  if (picture && picture.is_published) redirect('/picture/' + picture.id);
  const user = await getSessionUser();
  const isModerator = user?.status === 'moderator';
  const isOwner = user?.id === picture?.user_id;
  const isRejected = picture?.moderation_status === 'rejected';

  if (!picture || (isRejected && !isModerator && !isOwner)) {
    return {
      title: `Picture not found`,
    };
  }
  const pictureRes = (await fetchFullPictureData([picture.id]))[0];
  return {
    title: `Picture by ${pictureRes.user_username} (Preview)`,
    description: pictureRes.description,
    openGraph: {
      title: `Picture by ${pictureRes.user_username} (Preview)`,
      description: pictureRes.description,
      url: 'https://app.simpictureRess.com/pictureRes/' + pictureRes.id,
      images: [
        {
          url: `https://d1ikoftgz8tdc3.cloudfront.net/${pictureRes.image}.jpg`,
          type: 'image/jpeg',
          width: getRatioInfo(pictureRes.aspect_ratio as RatioString).sizes.full
            .width,
          height: getRatioInfo(pictureRes.aspect_ratio as RatioString).sizes
            .full.height,
          alt: `${convertLocationPrefix(pictureRes.location_prefix)} ${pictureRes.location_airport_icao ? pictureRes.location_airport_name + ' (' + pictureRes.location_airport_icao + ')' : pictureRes.location_string}`,
        },
      ],
      siteName: 'SimPictures',
      locale: 'en_US',
      license: pictureRes.usage_outside
        ? 'https://creativecommons.org/licenses/by-nd/4.0/'
        : 'All Rights Reserved',
      type: 'article',
    },
    article: {
      publishedTime: pictureRes.created_at,
      author: pictureRes.user_username,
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
  if (picture && picture.is_published) redirect('/picture/' + picture.id);
  const user = await getSessionUser();
  const isModerator = user?.status === 'moderator';
  const isOwner = user?.id === picture?.user_id;
  const isRejected = picture?.moderation_status === 'rejected';

  if (!picture || (isRejected && !isModerator && !isOwner)) {
    return notFound();
  }

  const data = (await fetchFullPictureData([picture.id]))[0];
  return <PictureCard data={data} />;
}
