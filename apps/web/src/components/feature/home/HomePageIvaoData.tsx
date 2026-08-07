import { fetchIvaoEvents } from '@/services/homePage.service';
import { HomePageIvao } from './HomePageIvao';

export const HomePageIvaoData = async () => {
  const data = await fetchIvaoEvents();
  return <HomePageIvao data={data} />;
};
