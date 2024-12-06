"use client";

import { Suspense } from "react";
import Find from "./Find";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";

export default function Page() {
  return (
    <>
      <Suspense fallback={<LoadingAnimationCircle />}>
        <Find />
      </Suspense>
    </>
  );
}
