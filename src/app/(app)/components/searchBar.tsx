"use client"

import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react";

export default function SearchBar ({onTop}: {onTop: boolean}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [inputValue, setInputValue] = useState<string>(searchParams.get("q") as string || "")

  const find = (e: any) => {
    const newValue = e.target.value
    setInputValue(newValue)
    if ((pathname !== "/find" && newValue !== "") || pathname === "/find") {
      router.push(`/app/find?q=${newValue}`);
    }
  }

  return(
    <>
      <div className="block relative">
        <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-color-secondary" />
        <input className={`form-input transition-colors duration-200 cursor-pointer with-border dark:bg-bw1 ${!onTop && "with-background" } with-rounded`} type="search" autoComplete="off" placeholder="Search (inop)" id="search" name="search" value={inputValue} onChange={find} />
      </div>
    </>
  )
}