import { connection } from 'next/server';
import { fetchVatsimEvents } from '@/services/homePage.service';
import { HomePageVatsim } from './HomePageVatsim';

export const HomePageVatsimData = async () => {
  await connection();
  const data = await fetchVatsimEvents();
  return <HomePageVatsim data={data} />;
};
