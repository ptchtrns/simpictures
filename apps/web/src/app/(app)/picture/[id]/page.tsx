import type { Metadata } from 'next';
import { getPictureTitle } from '@simpictures/shared';
import { fetchPictureById } from '@/services/pictures/getPictures.service';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/common/JsonLd';
import PicturePage from '@/components/feature/picture/PicturePage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { pictureDescription, pictureImage } from '@/lib/utils/pictureText';
import { breadcrumbData, pictureData } from '@/lib/utils/structuredData';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const idNumber = Number((await params).id);
  if (!Number.isInteger(idNumber)) {
    return {
      title: `Picture not found`,
    };
  }
  const user = await getSessionUser();
  const picture = await fetchPictureById(idNumber, user);
  if (!picture || picture.status !== 'accepted')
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
    ...pageMetadata({
      title: getPictureTitle(
        { ...picture, username: picture.userUsername },
        { seo: true },
      ),
      description: pictureDescription(picture),
      path: `/picture/${picture.id}`,
      image: pictureImage(picture),
      openGraph: {
        type: 'article',
        publishedTime: new Date(
          picture.acceptedAt ?? picture.createdAt,
        ).toISOString(),
        authors: picture.userUsername ? [picture.userUsername] : [],
      },
    }),
    keywords: keywords.filter((keyword) => keyword !== null),
    authors: picture.userUsername
      ? {
          name: picture.userUsername,
          url: `/member/${encodeURIComponent(picture.userUsername)}`,
        }
      : undefined,
  };
}

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const idNumber = Number((await params).id);
  if (!Number.isInteger(idNumber)) {
    notFound();
  }
  const user = await getSessionUser();
  const picture = await fetchPictureById(idNumber, user);
  if (!picture || picture.status !== 'accepted') notFound();

  const username = picture.userUsername;
  const title = getPictureTitle({ ...picture, username }, { seo: true });
  return (
    <>
      <JsonLd data={pictureData(picture)} />
      <JsonLd
        data={breadcrumbData([
          ...(username
            ? [
                {
                  name: username,
                  path: `/member/${encodeURIComponent(username)}`,
                },
              ]
            : []),
          { name: title, path: `/picture/${picture.id}` },
        ])}
      />
      <h1 className="sr-only">{title}</h1>
      <PicturePage initialData={picture} />
    </>
  );
};

export default Page;
