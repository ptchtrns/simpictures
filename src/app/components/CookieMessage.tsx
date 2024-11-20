"use client";

import { StyledButton } from "./styledComponents/StyledButton";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { StyledLink } from "./styledComponents/StyledLink";
import { useEffect, useState } from "react";

export default function CookieMessage({
  bottomMenu,
}: {
  bottomMenu?: boolean;
}) {
  const [consent, setConsent] = useState(true);
  useEffect(() => {
    if (typeof window !== "undefined") {
      setConsent(localStorage?.getItem("cookie_message") === "accept");
    }
  }, []);
  if (!consent) {
    return (
      <div
        className={`fixed z-10 ${bottomMenu ? "bottom-16 md:bottom-0" : "bottom-0"} left-0 right-0 w-full`}
      >
        <div className="py-3 px-4 my-3 mx-3 sm:mx-14 md:mx-32 xl:mx-52 2xl:mx-auto w-auto 2xl:w-[1300px] flex items-center backdrop-blur-3xl bg-bw6/[.92] dark:bg-bw0/[.92] x-10 z-[20] with-rounded with-border">
          <span className="grow pr-4 text-pretty">
            This website uses cookies for best experience.{" "}
            <StyledLink
              href="https://simpictures.com/docs/cookies/"
              withIcon
              isExternal
            >
              Learn more
            </StyledLink>
          </span>
          <StyledButton
            submit
            icon={faCheck}
            text="Accept"
            onClick={() => {
              setConsent(true);
              localStorage.setItem("cookie_message", "accept");
            }}
            buttonClassName="btn-green"
            className="text-white inline-block"
          />
        </div>
      </div>
    );
  }
}
