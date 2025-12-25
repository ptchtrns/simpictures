import ListPictures from "../../components/picture/ListPictures";
import { getRatioInfo, RatioString } from "@/lib/imageProcessing/imageSizes";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import pgConnect from "@/lib/pgConnect";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import getFullPictureData from "@/app/api/v1/picture/getFullPictureData";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PictureSkeleton from "../../components/picture/PictureSkeleton";
import BlockElement from "@/app/components/BlockElement";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const idNumber = Number((await params).id);
  if (!Number.isInteger(idNumber)) {
    return {
      title: `Picture not found`,
    };
  }
  const picture: pgFullPicture = (await getFullPictureData([idNumber]))[0];
  if (!picture || picture.is_published === false)
    return {
      title: `Picture not found`,
    };
  const keywords = [
    picture.flightsim_name,
    picture.flightsim_short_name,
    picture.aircraft_name,
  ];
  if (picture.departure_airport_id && picture.arrival_airport_id) {
    keywords.push(
      picture.departure_airport_icao,
      picture.departure_airport_name,
      picture.arrival_airport_icao,
      picture.arrival_airport_name,
    );
  }
  if (picture.airline_id) keywords.push(picture.airline_name);
  if (picture.callsign) keywords.push(picture.callsign);
  if (picture.aircraft_registration)
    keywords.push(picture.aircraft_registration);
  picture.addons.forEach((addon) => keywords.push(addon.name));
  return {
    title: `${picture.aircraft_registration || picture.aircraft_code} ${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ?? picture.location_string}`,
    author: picture.user_username,
    description: picture.description,
    keywords: keywords,
    openGraph: {
      title: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
      description: picture.description,
      url: "https://simpictures.com/picture/" + picture.id, // Replace with the actual URL
      images: [
        {
          url: `https://d1ikoftgz8tdc3.cloudfront.net/${picture.image}.jpg`,
          type: "image/jpeg",
          width: getRatioInfo(picture.aspect_ratio as RatioString).sizes.full.width,
          height: getRatioInfo(picture.aspect_ratio as RatioString).sizes.full.height,
          alt: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
        },
      ],
      siteName: "SimPictures",
      locale: "en_US",
      license: picture.usage_outside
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

// Because of Cache Components, dynamic generateViewport had to be removed

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<BlockElement><PictureSkeleton /></BlockElement>}>
      <PictureGate params={params} />
    </Suspense>
  )
}

const PictureGate = async ({ params }: { params: Promise<{ id: string }> }) => {
  const idNumber = Number((await params).id);
  if (!Number.isInteger(idNumber)) {
    notFound();
  }
  const client = await pgConnect();
  const pictureExists = (
    await client.query(
      `SELECT EXISTS (SELECT 1 FROM pictures WHERE id = $1 AND is_published = true)`,
      [idNumber],
    )
  ).rows[0]["exists"];
  if (pictureExists) {
    return (
      <ListPictures
        initialPage={"/picture/" + idNumber}
        filter={JSON.stringify({ id: idNumber })}
        multiplePictures={false}
        listStyle="list"
      />
    );
  } else {
    notFound();
  }
}
