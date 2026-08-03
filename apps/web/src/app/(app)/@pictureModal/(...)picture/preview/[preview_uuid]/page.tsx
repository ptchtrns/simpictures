import PicturePreviewModalPage from '@/components/feature/picture/PicturePreviewModalPage';

// Content is entirely client/query-derived and can legitimately render
// nothing, so it can't be validated for instant navigation.
export const instant = false;

export default function Page() {
  return <PicturePreviewModalPage />;
}
