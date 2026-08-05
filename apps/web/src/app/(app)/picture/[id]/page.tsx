import {
  generatePictureUrl,
  getPictureTitle,
  getRatioInfo,
  RatioString,
} from '@simpictures/shared';
import { fetchPictureById } from '@/services/pictures/getPictures.service';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { notFound } from 'next/navigation';
import PictureCard from '@/components/feature/picture/PictureCard';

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
  /*
   * Deliberately anonymous: the head of a public page must not vary by viewer,
   * and reading the session here would make it dynamic.
   */
  const picture = await fetchPictureById(idNumber, null);
  if (!picture || picture.isPublished === false)
    return {
      title: `Picture not found`,
    };
  const keywords = [
    picture.flightsimName,
    picture.flightsimShortName,
    picture.aircraftName,
  ];
  if (picture.departureAirportId && picture.arrivalAirportId) {
    keywords.push(
      picture.departureAirportIcao,
      picture.departureAirportName,
      picture.arrivalAirportIcao,
      picture.arrivalAirportName,
    );
  }
  if (picture.airlineId) keywords.push(picture.airlineName);
  if (picture.callsign) keywords.push(picture.callsign);
  if (picture.aircraftRegistration) keywords.push(picture.aircraftRegistration);
  picture.addons.forEach((addon) => keywords.push(addon.name));
  return {
    title: getPictureTitle(
      { ...picture, username: picture.userUsername },
      { seo: true },
    ),
    author: picture.userUsername,
    description: picture.description,
    keywords: keywords,
    openGraph: {
      title: getPictureTitle(
        {
          category: picture.category,
          subcategory: picture.subcategory,
          aircraftName: picture.aircraftName,
          locationAirportIcao: picture.locationAirportIcao,
          locationString: picture.locationString,
        },
        { seo: true },
      ),
      description: picture.description,
      url: 'https://simpictures.com/picture/' + picture.id, // Replace with the actual URL
      images: [
        {
          url: generatePictureUrl(
            picture.storageVersion,
            picture.image,
            'full',
          ),
          type: 'image/jpeg',
          width: getRatioInfo(picture.aspectRatio as RatioString).sizes.full
            .width,
          height: getRatioInfo(picture.aspectRatio as RatioString).sizes.full
            .height,
          title: getPictureTitle(
            {
              category: picture.category,
              subcategory: picture.subcategory,
              aircraftName: picture.aircraftName,
              locationAirportIcao: picture.locationAirportIcao,
              locationString: picture.locationString,
            },
            { seo: true },
          ),
        },
      ],
      siteName: 'SimPictures',
      locale: 'en_US',
      license: picture.usageOutside
        ? 'https://creativecommons.org/licenses/by-nd/4.0/'
        : 'All Rights Reserved',
      type: 'article',
    },
    article: {
      publishedTime: picture.createdAt,
      author: picture.userUsername,
    },
  };
}

// Because of Cache Components, dynamic generateViewport had to be removed

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const idNumber = Number((await params).id);
  if (!Number.isInteger(idNumber)) {
    notFound();
  }
  const user = await getSessionUser();
  const picture = await fetchPictureById(idNumber, user);
  if (!picture || !picture.isPublished) notFound();

  return <PictureCard data={picture} />;
};

export default Page;
