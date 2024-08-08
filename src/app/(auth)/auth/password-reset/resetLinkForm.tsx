"use client"

import Link from "next/link"
import { useFormState, useFormStatus } from "react-dom"
import sendResetLink from "@/app/actions/auth/sendResetLink";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faAngleRight,
  faKey,
  faEnvelope,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import FormMessage from "@/app/components/FormMessage";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { useEffect, useRef } from "react";


function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <div className="block relative mb-4">
      <FontAwesomeIcon
        icon={faAngleRight}
        className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
        color="white"
      />
      <button className="btn btn-blue w-full" type="submit" aria-disabled={pending}>
        {pending ? "Loading..." : "Reset"}
      </button>
    </div>
  );
}

export default function ResetLinkForm(){

  let initialState: any = {
    email: "",
    captcha: "",
    result: ""
  }

  const [state, formAction] = useFormState(sendResetLink, initialState);

  const hcaptchaRef = useRef<HCaptcha>(null);

  useEffect(() => {
    if (hcaptchaRef.current) {
      hcaptchaRef.current.resetCaptcha();
    }
  }, [state])

    return(
      <>
      <div className="relative h-14 py-2 mb-6">
        <Link href="/auth/">
          <FontAwesomeIcon
            icon={faAngleLeft}
            className="absolute m-auto top-0 bottom-0 text-2xl"
          />
        </Link>
      </div>
      <h1 className="text-4xl font-extrabold block mb-2">
        Password reset
      </h1>
      <span className="text-base font-normal block mb-6">
        You will get a link on your email to reset your password.
      </span>
      <form action={formAction}>
        <div className="mt-2">
          <label htmlFor="email" className="mb-2 block">E-mail</label>
          <StyledInput icon={faEnvelope} type="text" placeholder="E-mail" id="email" name="email" required={true} maxLength={100} message={state?.email} />
        </div>
        <div className="mb-4">
          <HCaptcha
            sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
            ref={hcaptchaRef}
          />
          <FormMessage>{state.captcha}</FormMessage>
        </div>
        <div>
          <SubmitButton />
        </div>

        <div>
          <p aria-live="polite" className="text-red">{state?.result}</p>
        </div>
      </form>
    </>
    )
}