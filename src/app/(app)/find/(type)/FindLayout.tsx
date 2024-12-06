"use client";

import { Tab, Tabs } from "@/app/components/Tabs";
import { usePathname, useSearchParams } from "next/navigation";
import { ReactNode, Suspense, useState } from "react";
import SearchBar from "../../components/SearchBar";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";

const FindLayout = ({ children }: { children: ReactNode }) => {
  return (
    <Suspense fallback={<LoadingAnimationCircle />}>
      <FindLayoutInner>{children}</FindLayoutInner>
    </Suspense>
  );
};

const FindLayoutInner = ({ children }: { children: ReactNode }) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState<string>(
    (searchParams.get("q") as string) || "",
  );
  return (
    <>
      <div className="md:hidden">
        <Suspense>
          <SearchBar
            onTop={false}
            inputValue={inputValue}
            setInputValue={setInputValue}
          />
        </Suspense>
      </div>
      <div>
        <Tabs>
          <Tab
            href="/find/members"
            active={pathname.startsWith("/find/members")}
          >
            Members
          </Tab>
          <Tab
            href="/find/pictures"
            active={pathname.startsWith("/find/pictures")}
          >
            Pictures
          </Tab>
        </Tabs>
        {children}
      </div>
    </>
  );
};

export default FindLayout;
