import { notFound } from 'next/navigation';
import { cacheLife } from 'next/cache';

export async function generateMetadata() {
  return {
    title: 'Not Found',
  };
}

const NotFound = async () => {
  'use cache';
  cacheLife('max');
  notFound();
};

export default NotFound;
