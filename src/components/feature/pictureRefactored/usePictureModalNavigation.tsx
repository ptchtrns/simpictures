// usePictureNavigation.ts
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
  const current = (currentId && path !== originUrl && path.startsWith("/picture/")) ? pictureById[currentId] : null;
  console.log(current)
  useEffect(() => {
    if (currentId && current && !current.next && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [current, currentId, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const goToPrev = () => { if (current?.prev) router.push(`/picture/${current.prev.id}`); };
  const goToNext = () => { if (current?.next) router.push(`/picture/${current.next.id}`); };
  const goToOrigin = () => { console.log(originUrl); router.push(originUrl); };

  return { current, goToOrigin, goToPrev, goToNext };
}