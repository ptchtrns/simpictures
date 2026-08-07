'use client';

import {
  createContext,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

export const ModalContext = createContext({
  modalsCount: 0,
  incrementModals: () => {},
  decrementModals: () => {},
  resetModals: () => {},
  subscribe: (_fn: () => void) => () => {},
  closeAllModals: () => {},
});

const ModalWrapper = ({ children }: { children: ReactNode }) => {
  const [modalsCount, setModalsCount] = useState(0);
  const closeSubscribersRef = useRef<Set<() => void>>(new Set());

  useEffect(() => {
    if (modalsCount > 0) {
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.setProperty(
        '--scrollbar-width',
        `${scrollbarWidth}px`,
      );
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [modalsCount]);

  const incrementModals = useCallback(() => setModalsCount((p) => p + 1), []);

  const decrementModals = useCallback(
    () => setModalsCount((p) => Math.max(p - 1, 0)),
    [],
  );

  const resetModals = () => setModalsCount(0);

  const subscribe = useCallback((fn: () => void) => {
    closeSubscribersRef.current.add(fn);
    return () => closeSubscribersRef.current.delete(fn);
  }, []);

  const closeAllModals = () =>
    closeSubscribersRef.current.forEach((fn) => fn());

  return (
    <ModalContext.Provider
      value={{
        modalsCount,
        incrementModals,
        decrementModals,
        resetModals,
        subscribe,
        closeAllModals,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
};

export default ModalWrapper;
