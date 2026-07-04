import { notFound } from 'next/navigation';
import { cacheLife } from 'next/cache';

export async function generateMetadata() {
  return {
    title: 'Not Found',
  };
}

export default async function NotFound() {
  'use cache';
  cacheLife('max');
  notFound();
}
