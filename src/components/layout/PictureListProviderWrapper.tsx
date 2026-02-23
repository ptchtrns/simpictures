"use client";

import dynamic from "next/dynamic";
import { ReactNode } from "react";

// This wrapper is made to avoid errors, happening when trying to render an uncached SSR page

const PictureListProvider = dynamic(
  () => import('@/components/feature/pictureRefactored/PictureListProvider').then(mod => mod.PictureListProvider),
  { ssr: false }
);

export default function PictureListProviderWrapper({ children }: { children: ReactNode }) {
  return (
    <PictureListProvider>
      {children}
    </PictureListProvider>
  );
}
