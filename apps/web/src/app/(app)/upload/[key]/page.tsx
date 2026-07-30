import Metadata from '@/components/feature/upload/Metadata';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import { notFound } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';

const Page = async ({ params }: { params: Promise<{ key: string }> }) => {
  const key = (await params).key;
  if (!isValidUUID(key)) return notFound();
  const user = await getSessionUser();
  const picture = await fetchPictures({ user, uuids: [key] });

  if (!picture.rows[0]) {
    return {
      title: `Picture not found`,
    };
  }
  return <Metadata data={picture.rows[0]} />;
};

export default Page;
