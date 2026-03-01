"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { usePictureList } from "./PictureListProvider";
import { useEffect } from "react";

export function usePictureModalNavigation() {
  const router = useRouter();
  const path = usePathname();
  const params = useParams();
  const { pictureById, fetchNextPage, hasNextPage, isFetchingNextPage, originUrl } = usePictureList();

  const currentId = params.id ? Number(params.id) : null;
  const currentPreviewUuid = params.preview_uuid ? params.preview_uuid : null;
  const current = ((currentId || currentPreviewUuid) && path !== originUrl && path.startsWith("/picture/")) ? pictureById[(currentId ?? currentPreviewUuid) as (number | string)] : null;
  useEffect(() => {
    if (current && !current.next && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [current, currentId, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const goToOrigin = () => router.push(originUrl);

  return { current, goToOrigin };
}