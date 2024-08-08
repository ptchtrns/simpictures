"use client"

import { StyledButton } from "./styledComponents/StyledButton"
import { faCheck } from "@fortawesome/free-solid-svg-icons"
import { StyledLink } from "./styledComponents/StyledLink"
import { allowCookies, cookiesAllowed } from "../actions/cookies"
import { useEffect, useState } from "react"

export default function CookieMessage () {
  const [consent, setConsent] = useState(true)
  useEffect(() => {
    async function fetch () {
      setConsent(await cookiesAllowed())
    }
    fetch()
  }, [])
  if(!consent){
    return(
      <div className="fixed bottom-0 left-0 right-0 w-full">
        <div className="py-4 px-6 my-3 mx-3 sm:mx-12 md:mx-24 xl:mx-32 2xl:mx-auto w-auto 2xl:w-[1300px] flex items-center backdrop-blur-3xl bg-bw6/[.86] dark:bg-bw0/[.86] x-10 z-[20] with-rounded with-border">
          <span className="grow text-lg md:text-xl pr-4 text-pretty">This website uses cookies for best experience. <StyledLink href="/policies/cookies/" withIcon isExternal>Learn more</StyledLink></span>
          <StyledButton submit icon={faCheck} text="Accept" onClick={() => {
            allowCookies()
            setConsent(true)
          }} buttonClassName="btn-green" className="text-white inline-block" />
        </div>
      </div>
    )
  }
}