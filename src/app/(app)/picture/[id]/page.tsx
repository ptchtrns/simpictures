import NoPicture from "./NoPicture";
import ListPictures from "../../components/picture/ListPictures";
import { imageSizes } from "@/lib/imageSizes";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import pgConnect from "@/lib/pgConnect";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import getFullPictureData from "@/app/api/v1/picture/getFullPictureData";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const picture: pgFullPicture = await getFullPictureData((await params).id);
  if (!picture)
    return {
      title: `Picture not found`,
    };
  return {
    title: `Picture by ${picture.user_username}`,
    description: picture.description,
    openGraph: {
      title: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
      description: picture.description,
      url: "https://app.simpictures.com/picture/" + picture.id, // Replace with the actual URL
      images: [
        {
          url: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
          type: "image/jpeg",
          width: imageSizes(picture.aspect_ratio).width,
          height: imageSizes(picture.aspect_ratio).height,
          alt: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
        },
      ],
      siteName: "SimPictures",
      publishedTime: picture.created_at,
      author: picture.user_username,
      locale: "en_US",
      license: picture.usage_outside
        ? "https://creativecommons.org/licenses/by-nd/4.0/"
        : "All Rights Reserved",
    },
  };
}

export default async function PicturePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await pgConnect();
  const pictureExists = (
    await client.query(`SELECT EXISTS (SELECT 1 FROM pictures WHERE id = $1)`, [
      (await params).id,
    ])
  ).rows[0]["exists"];
  if (pictureExists) {
    return (
      <>
        <ListPictures
          filter={JSON.stringify({ id: (await params).id })}
          multiplePictures={false}
        />
      </>
    );
  } else {
    return (
      <>
        <NoPicture />
      </>
    );
  }
}
