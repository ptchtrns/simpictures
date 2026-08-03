import { fetchVatsimEvents } from '@/services/homePage.service';
import { HomePageVatsim } from './HomePageVatsim';

export const HomePageVatsimData = async () => {
  const data = await fetchVatsimEvents();
  return <HomePageVatsim data={data} />;
};
