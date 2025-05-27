"use client";

import { createContext, ReactNode, useState } from "react";

export const ModalContext = createContext({
    modalsCount: 0,
    incrementModals: () => {},
    decrementModals: () => {},
    resetModals: () => {},
});

// For managing multiple modals in the app

const ModalWrapper = ({ children }: { children: ReactNode }) => {
    const [modalsCount, setModalsCount] = useState(0);
  
    const incrementModals = () => {
        document.body.style.overflow = "hidden";
        setModalsCount((prev) => prev + 1);
    };
    const decrementModals = () => {
        if (modalsCount === 1) document.body.style.overflow = "";
        setModalsCount((prev) => Math.max(prev - 1, 0));
    };
    const resetModals = () => {
      document.body.style.overflow = "";
      setModalsCount(0);
    }
  
    return (
      <ModalContext.Provider value={{ modalsCount, incrementModals, decrementModals, resetModals }}>
        {children}
      </ModalContext.Provider>
    );
};

export default ModalWrapper;