"use client";

import { useState, useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { signUp } from "@/app/actions/auth/signUp";
import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faAngleLeft,
  faUser,
  faKey,
  faEnvelope,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import Checkbox from "@/app/components/styledComponents/Checkbox";
import FormMessage from "@/app/components/FormMessage";
import HCaptcha from "@hcaptcha/react-hcaptcha";

const initialState = {
  username: "",
  email: "",
  password: "",
  passwordConfirm: "",
  agree: "",
  captcha: "",
  result: ""
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <div className="block relative mb-4">
      <FontAwesomeIcon
        icon={faUserPlus}
        className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
        color="white"
      />
      <button className="btn btn-blue w-full" type="submit" aria-disabled={pending}>
        {pending ? "Loading..." : "Sign up"}
      </button>
    </div>
  );
}

export default function SignUpForm() {
  const [state, formAction] = useFormState(signUp, initialState);
  const hcaptchaRef = useRef<HCaptcha>(null);
  const [platformValue, setPlatformValue] = useState("")
    
  useEffect(() => {
    if ((window.navigator as any).userAgentData) {
      let browser = (window.navigator as any).userAgentData.brands?.[0]?.brand ?? "Unknown browser";
      let platform = (window.navigator as any).userAgentData.platform ?? "unknown platform";
      setPlatformValue(browser + ", " + platform);
    } else {
      // Set a default value for platformInput if necessary
      setPlatformValue("Unknown");
    }
  }, [])

  useEffect(() => {
    if (hcaptchaRef.current) {
      hcaptchaRef.current.resetCaptcha();
    }
  }, [state])

  return (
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
        Set up a fresh account!
      </h1>
      <span className="text-base font-normal block mb-6">
        Welcome onboard! Get started by creating a new account.
      </span>
      <form action={formAction}>
        <input type="hidden" id="platform" name="platform" defaultValue={platformValue} required />
        <label htmlFor="usernameRegister" className="mb-2 block">Username</label>
        <StyledInput icon={faUser} type="text" required name="username" placeholder="Username" id="usernameRegister" message={state?.username} />
        <label htmlFor="emailRegister" className="mb-2 block">E-mail</label>
        <StyledInput icon={faEnvelope} type="text" required name="email" placeholder="E-mail" id="usernameRegister" message={state?.email} />
        <label htmlFor="passwordRegister" className="mb-2 block">Password</label>
        <StyledInput icon={faEnvelope} type="password" required name="password" placeholder="Password" id="passwordRegister" message={state?.password} />
        <label htmlFor="passwordConfirmRegister" className="mb-2 block">Confirm password</label>
        <StyledInput icon={faEnvelope} type="password" required name="passwordConfirm" placeholder="Confirm password" id="passwordConfirmRegister" message={state?.passwordConfirm} />
        <Checkbox id="agree" name="agree" onChange={() => {}} className="mb-4" message={state.agree} required>I agree to Privacy Policy and Terms and Conditions</Checkbox>
        <Checkbox id="newsletter" name="newsletter" onChange={() => {}} className="mb-4">I would like to receive the newsletter (it is very cool)</Checkbox>
        <div className="mb-4">
          <HCaptcha
            sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
            ref={hcaptchaRef}
          />
          <FormMessage>{state.captcha}</FormMessage>
        </div>
        <FormMessage>{state.result}</FormMessage>
        <div>
          <SubmitButton />
        </div>
      </form>
    </>
  );
}
