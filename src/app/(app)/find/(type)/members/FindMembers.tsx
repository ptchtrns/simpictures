"use client";

import ListUsers from "@/app/(app)/components/user/ListUsers";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect } from "react";

const FindMembers = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") || "";

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(name, value); // Set or update the 'q' parameter

      return `?${params.toString()}`; // Return with '?' for correct URL
    },
    [searchParams],
  );

  useEffect(() => {
    // router.push(pathname + createQueryString("contentType", contentType));
  }, [createQueryString, pathname, router]);

  return (
    <div className="mt-4">
      <ListUsers q={q} />
    </div>
  );
};

export default FindMembers;
