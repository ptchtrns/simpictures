import { imageSizes } from "@/lib/imageSizes";
import { pgFullUnpublishedPicture } from "@/app/types/data/pgPicture";
import pgConnect from "@/lib/pgConnect";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import ListPictures from "@/app/(app)/components/picture/ListPictures";
import getFullUnpublishedPictureData from "@/app/api/v1/unpublished-picture/getFullUnpublishedPictureData";
import { redirect } from "next/navigation";
import { validate as isValidUUID } from "uuid";
import NotFound from "@/app/(app)/not-found";
import CheckAuth from "@/lib/types/CheckAuth";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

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
  if (
    !picture ||
    (picture.moderation_status === "rejected" &&
      (!user || user.status !== "moderator") &&
      (!user || user.id !== picture.user_id))
  )
    return {
      title: `Picture not found`,
    };
  const pictureRes: pgFullUnpublishedPicture =
    await getFullUnpublishedPictureData(picture.id);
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
          width: imageSizes(pictureRes.aspect_ratio).full.width,
          height: imageSizes(pictureRes.aspect_ratio).full.height,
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

export async function generateViewport({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const key = (await params).key;
  if (!isValidUUID(key))
    return {
      themeColor: "#1DA4DE",
    };

  const client = await pgConnect();
  const picture = (
    await client.query(
      `SELECT id, moderation_status, is_published, accent_color, user_id FROM pictures WHERE preview_uuid = $1`,
      [key],
    )
  ).rows[0];
  const user: CheckAuth | null = await internal_checkAuth();
  if (
    !picture ||
    (picture.moderation_status === "rejected" &&
      (!user || user.status !== "moderator") &&
      (!user || user.id !== picture.user_id))
  )
    return {
      themeColor: "#1DA4DE",
    };

  if (picture && picture.is_published) redirect("/picture/" + picture.id);

  return {
    themeColor: "#" + picture.accent_color,
  };
}

export default async function PicturePage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const key = (await params).key;
  if (!isValidUUID(key)) return <NotFound />;
  const client = await pgConnect();
  const picture = (
    await client.query(
      `SELECT id, moderation_status, is_published, user_id FROM pictures WHERE preview_uuid = $1`,
      [key],
    )
  ).rows[0];
  if (picture && picture.is_published) redirect("/picture/" + picture.id);
  const user: CheckAuth | null = await internal_checkAuth();
  if (
    !picture ||
    (picture.moderation_status === "rejected" &&
      (!user || user.status !== "moderator") &&
      (!user || user.id !== picture.user_id))
  )
    return <NotFound />;
  return (
    <>
      <ListPictures
        initialPage={"/picture/preview/" + key}
        filter={JSON.stringify({})}
        isPublished="unpublished"
        multiplePictures={false}
        previewId={(await params).key}
        listStyle="list"
      />
    </>
  );
}
