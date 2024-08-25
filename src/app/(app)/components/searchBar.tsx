"use client"

import StyledInput from "@/app/components/styledComponents/StyledInput";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react";

export default function SearchBar ({onTop}: {onTop: boolean}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState<string>(searchParams.get("q") as string || "")

  const find = (newValue: any) => {
    setInputValue(newValue)
    if ((pathname !== "/find" && newValue !== "") || pathname === "/find") {
      router.push(`/find?q=${newValue}`);
    }
  }

  return(
    <>
      <StyledInput icon={faMagnifyingGlass} type="text" placeholder="Type to search..." id="search" name="search" value={inputValue} onChange={find} noBottomMargin contrast />
    </>
  )
}