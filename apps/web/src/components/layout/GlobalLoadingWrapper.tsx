"use client";

import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useState,
} from "react";

export const GlobalLoadingContext = createContext<{
  globalLoadingWrapper: boolean;
  setGlobalLoadingWrapper: Dispatch<SetStateAction<boolean>>;
}>({
  globalLoadingWrapper: false,
  setGlobalLoadingWrapper: () => {},
});

const GlobalLoadingWrapper = ({ children }: { children: ReactNode }) => {
  const [globalLoadingWrapper, setGlobalLoadingWrapper] = useState<boolean>(false);

  return (
    <GlobalLoadingContext.Provider value={{ globalLoadingWrapper, setGlobalLoadingWrapper }}>
        <div
            className={`${globalLoadingWrapper ? "block" : "hidden"} rounded-xl fixed left-0 top-0 right-0 bottom-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-50 flex flex-col gap-4 items-center justify-center`}
        >
            <LoadingAnimationCircle />
        </div>
        {children}
    </GlobalLoadingContext.Provider>
  );
};

export default GlobalLoadingWrapper;
