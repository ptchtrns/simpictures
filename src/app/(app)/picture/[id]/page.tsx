import ListPictures from "../../components/picture/ListPictures";
import { imageSizes } from "@/lib/imageSizes";
import { pgFullPicture } from "@/app/types/data/pgPicture";
import pgConnect from "@/lib/pgConnect";
import locationPrefixConverter from "@/lib/locationPrefixConverter";
import getFullPictureData from "@/app/api/v1/picture/getFullPictureData";
import NotFound from "../../not-found";
import { pfpUrl } from "@/lib/profileImages";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const picture: pgFullPicture = (
    await getFullPictureData([Number((await params).id)])
  )[0];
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
    author_name: picture.user_username,
    author_url: `https://simpictures.com/member/${picture.user_id}`,
    author_icon_url: pfpUrl(picture.user_pfp),
    description: picture.description,
    keywords: keywords,
    openGraph: {
      title: `${locationPrefixConverter(picture.location_prefix)} ${picture.location_airport_icao ? picture.location_airport_name + " (" + picture.location_airport_icao + ")" : picture.location_string}`,
      description: picture.description,
      url: "https://simpictures.com/picture/" + picture.id,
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
      locale: "en_US",
      license: picture.usage_outside
        ? "https://creativecommons.org/licenses/by-nd/4.0/"
        : "All Rights Reserved",
      type: "article",
    },
    article: {
      publishedTime: picture.created_at,
      author: picture.user_username,
    }
  };
}

export async function generateViewport({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const picture: pgFullPicture = (
    await getFullPictureData([Number((await params).id)])
  )[0];
  if (!picture)
    return {
      themeColor: "#1DA4DE",
    };

  return {
    themeColor: "#"+picture.accent_color,
  };
}

export default async function PicturePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await pgConnect();
  const pictureExists = (
    await client.query(
      `SELECT EXISTS (SELECT 1 FROM pictures WHERE id = $1 AND is_published = true)`,
      [(await params).id],
    )
  ).rows[0]["exists"];
  if (pictureExists) {
    return (
      <>
        <ListPictures
          filter={JSON.stringify({ id: (await params).id })}
          multiplePictures={false}
          listStyle="list"
        />
      </>
    );
  } else {
    return (
      <>
        <NotFound />
      </>
    );
  }
}
