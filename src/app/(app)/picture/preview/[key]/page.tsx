import { getRatioInfo, RatioString } from "@/lib/imageProcessing/imageSizes";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import pgConnect from "@/lib/pgConnect";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import ListPictures from "@/app/(app)/components/picture/ListPictures";
import getFullUnpublishedPictureData from "@/app/api/v1/unpublished-picture/getFullUnpublishedPictureData";
import { notFound, redirect } from "next/navigation";
import { validate as isValidUUID } from "uuid";
import CheckAuth from "@/lib/types/CheckAuth";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { Suspense } from "react";
import PictureSkeleton from "@/app/(app)/components/picture/PictureSkeleton";
import BlockElement from "@/app/components/BlockElement";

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
  const client = await pgConnect();
  const picture = (
    await client.query(
      `SELECT id, moderation_status, is_published, user_id FROM pictures WHERE preview_uuid = $1`,
      [key],
    )
  ).rows[0];
  if (picture && picture.is_published) redirect("/picture/" + picture.id);
  const user: CheckAuth | null = await internal_checkAuth();
  const isModerator = user?.status === "moderator";
  const isOwner = user?.id === picture?.user_id;
  const isRejected = picture?.moderation_status === "rejected";

  if (!picture || (isRejected && !isModerator && !isOwner)) {
    return {
      title: `Picture not found`,
    };
  }
  const pictureRes: pgFullUnpublishedPicture =
    await getFullUnpublishedPictureData(picture.id, user);
  return {
    title: `Picture by ${pictureRes.user_username} (Preview)`,
    description: pictureRes.description,
    openGraph: {
      title: `Picture by ${pictureRes.user_username} (Preview)`,
      description: pictureRes.description,
      url: "https://app.simpictureRess.com/pictureRes/" + pictureRes.id, // Replace with the actual URL
      images: [
        {
          url: `https://d1ikoftgz8tdc3.cloudfront.net/${pictureRes.image}.jpg`,
          type: "image/jpeg",
          width: getRatioInfo(pictureRes.aspect_ratio as RatioString).sizes.full.width,
          height: getRatioInfo(pictureRes.aspect_ratio as RatioString).sizes.full.height,
          alt: `${locationPrefixConverter(pictureRes.location_prefix)} ${pictureRes.location_airport_icao ? pictureRes.location_airport_name + " (" + pictureRes.location_airport_icao + ")" : pictureRes.location_string}`,
        },
      ],
      siteName: "SimPictures",
      locale: "en_US",
      license: pictureRes.usage_outside
        ? "https://creativecommons.org/licenses/by-nd/4.0/"
        : "All Rights Reserved",
      type: "article",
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
  return (
    <Suspense fallback={<BlockElement><PictureSkeleton /></BlockElement>}>
      <PreviewPictureGate params={params} />
    </Suspense>
  );
}

const PreviewPictureGate = async ({ params }: { params: Promise<{ key: string }> }) => {
  const key = (await params).key;
  if (!isValidUUID(key)) return notFound();
  const client = await pgConnect();
  const picture = (
    await client.query(
      `SELECT id, moderation_status, is_published, user_id FROM pictures WHERE preview_uuid = $1`,
      [key],
    )
  ).rows[0];
  if (picture && picture.is_published) redirect("/picture/" + picture.id);
  const user: CheckAuth | null = await internal_checkAuth();
  const isModerator = user?.status === "moderator";
  const isOwner = user?.id === picture?.user_id;
  const isRejected = picture?.moderation_status === "rejected";

  if (!picture || (isRejected && !isModerator && !isOwner)) {
    return notFound();
  }
  return (
    <ListPictures
      initialPage={"/picture/preview/" + key}
      filter={JSON.stringify({})}
      isPublished="unpublished"
      multiplePictures={false}
      previewId={(await params).key}
      listStyle="list"
    />
  );
}
