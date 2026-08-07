import { usePathname } from 'next/navigation';
import { usePictureList } from './PictureListProvider';
import { useEffect } from 'react';

const NoPictureList = () => {
  const { setOriginUrl, setDisableNavigationInModal } = usePictureList();
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith('/picture/')) return;
    setOriginUrl(pathname);
    setDisableNavigationInModal(true);
  }, [setOriginUrl, setDisableNavigationInModal, pathname]);
};

export default NoPictureList;
