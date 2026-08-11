import { connection } from 'next/server';
import { fetchIvaoEvents } from '@/services/homePage.service';
import { HomePageIvao } from './HomePageIvao';

export const HomePageIvaoData = async () => {
  await connection();
  const data = await fetchIvaoEvents();
  return <HomePageIvao data={data} />;
};
