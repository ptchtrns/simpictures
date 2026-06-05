import { RefObject, useEffect } from 'react';

const useClickOutside = (
  callback: () => void,
  refs: RefObject<HTMLElement | null>[],
) => {
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      // Check if click is outside all specified refs
      const isOutside = refs.every(
        (ref) => ref.current && !ref.current.contains(event.target as Node),
      );
      if (isOutside) {
        callback();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [callback, refs]);
};

export default useClickOutside;
