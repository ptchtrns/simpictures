"use client";

import { Suspense } from "react";
import Find from "./Find";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";

export default function Page() {
  return (
    <>
      <Suspense fallback={<LoadingAnimationCircle />}>
        <Find />
      </Suspense>
    </>
  );
}
