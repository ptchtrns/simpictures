import { getRatioInfo, RatioString } from '@simpictures/shared';
import pool from '@/lib/db/pool';
import { convertLocationPrefix } from '@simpictures/shared';
import { notFound, redirect } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchFullPictureData } from '@/services/pictures/getPictureData.service';
import PictureCard from '@/components/feature/picture/PictureCard';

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
  const picture = (
    await pool.query(
      `SELECT id, moderation_status, is_published, user_id FROM pictures WHERE preview_uuid = $1`,
      [key],
    )
  ).rows[0];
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
      url: 'https://app.simpictureRess.com/pictureRes/' + pictureRes.id, // Replace with the actual URL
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
      publishedTime: picture.created_at,
      author: picture.user_username,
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
  const picture = (
    await pool.query(
      `SELECT id, moderation_status, is_published, user_id FROM pictures WHERE preview_uuid = $1`,
      [key],
    )
  ).rows[0];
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
