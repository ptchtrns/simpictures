import { fetchHighligtedPictures } from '@/services/homePage.service';
import { HighlightedSlider } from './HighlightedSlider';

export const HighlightedSliderData = async () => {
  const data = await fetchHighligtedPictures();
  return <HighlightedSlider data={data} />;
};
