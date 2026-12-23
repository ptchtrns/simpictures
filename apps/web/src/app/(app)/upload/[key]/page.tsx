import type { Metadata } from 'next';
import MetadataForm from '@/components/feature/upload/MetadataForm';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { fetchPictures } from '@/services/pictures/getPictures.service';
import { notFound, redirect } from 'next/navigation';
import { validate as isValidUUID } from 'uuid';
import { NO_INDEX } from '@/lib/utils/pageMetadata';

export const metadata: Metadata = {
  title: 'Edit picture',
  robots: NO_INDEX,
};

const Page = async ({ params }: { params: Promise<{ key: string }> }) => {
  const key = (await params).key;
  if (!isValidUUID(key)) return notFound();
  const user = await getSessionUser();
  if (!user) redirect('/auth/');
  const picture = await fetchPictures({ user, uuids: [key] });

  if (!picture.rows[0] || picture.rows[0].userId !== user.id) return notFound();
  return <MetadataForm data={picture.rows[0]} />;
};

export default Page;
