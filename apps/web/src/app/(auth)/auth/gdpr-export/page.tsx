import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import GdprDownloadForm from '@/components/feature/auth/GdprDownloadForm';

export const metadata: Metadata = {
  title: 'Download your data export',
};

interface GdprExportPageProps {
  searchParams: Promise<{
    key: string | null;
  }>;
}

export default async function Page({ searchParams }: GdprExportPageProps) {
  const requestKey: string = (await searchParams).key ?? '';

  if (requestKey === '') {
    redirect('/auth');
  }

  return <GdprDownloadForm requestKey={requestKey} />;
}
