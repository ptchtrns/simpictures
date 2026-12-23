import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchPictureByPreviewUuid } from '@/services/pictures/getPictures.service';
import PicturePage from '@/components/feature/picture/PicturePage';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { pictureDescription, pictureImage } from '@/lib/utils/pictureText';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const key = (await params).key;
  if (!isValidUUID(key))
    return {
      title: `Picture not found`,
    };
  const user = await getSessionUser();
  const pictureRes = await fetchPictureByPreviewUuid(key, user);
  if (!pictureRes)
    return {
      title: `Picture not found`,
    };
  if (pictureRes.status === 'accepted') redirect('/picture/' + pictureRes.id);

  return pageMetadata({
    title: `Picture by ${pictureRes.userUsername} (Preview)`,
    description: pictureDescription(pictureRes),
    path: `/picture/preview/${key}`,
    image: pictureImage(pictureRes),
    index: false,
  });
}

const Page = async ({ params }: { params: Promise<{ key: string }> }) => {
  const key = (await params).key;
  if (!isValidUUID(key)) return notFound();

  const user = await getSessionUser();
  const data = await fetchPictureByPreviewUuid(key, user);
  if (!data) return notFound();
  if (data.status === 'accepted') redirect('/picture/' + data.id);

  return <PicturePage initialData={data} />;
};

export default Page;
