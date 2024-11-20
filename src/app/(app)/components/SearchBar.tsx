"use client";

import StyledInput from "@/app/components/styledComponents/StyledInput";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { ChangeEvent, Dispatch, SetStateAction, useCallback } from "react";

export default function SearchBar({
  onTop, // eslint-disable-line @typescript-eslint/no-unused-vars
  inputValue,
  setInputValue,
}: {
  onTop: boolean;
  inputValue: string;
  setInputValue: Dispatch<SetStateAction<string>>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(name, value); // Set or update the 'q' parameter

      return `?${params.toString()}`; // Return with '?' for correct URL
    },
    [searchParams],
  );

  const find = (newValue: string) => {
    setInputValue(newValue);

    if (pathname !== "/find" && newValue !== "") {
      router.push(`/find?q=${newValue}`);
    } else if (newValue !== "") {
      // Handle case where there are other parameters in the URL
      router.push(pathname + createQueryString("q", newValue));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      find(inputValue);
    }
  };

  return (
    <>
      <StyledInput
        icon={faMagnifyingGlass}
        type="text"
        placeholder="Type to search..."
        id="search"
        name="search"
        value={inputValue}
        onChange={(e: ChangeEvent<HTMLInputElement>) => find(e.target.value)}
        noBottomMargin
        contrast
        onKeyDown={handleKeyDown}
      />
    </>
  );
}
