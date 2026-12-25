import { useContext } from 'react';
import { GlobalLoadingContext } from '@/components/layout/GlobalLoadingWrapper';
import { ThemeContext } from '@/components/layout/ThemeWrapper';

const useSignOut = () => {
  const { setThemeState } = useContext(ThemeContext);
  const { setGlobalLoadingWrapper } = useContext(GlobalLoadingContext);

  return async () => {
    setGlobalLoadingWrapper(true);
    setThemeState(null);
    await fetch('/api/v1/auth/sign-out', { method: 'POST' });
    setGlobalLoadingWrapper(false);
    location.reload();
  };
};

export default useSignOut;
