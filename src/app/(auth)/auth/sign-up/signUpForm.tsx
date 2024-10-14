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
import { useSearchParams } from "next/navigation";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import AuthBackButton from "../AuthBackButton";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";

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
    <StyledButton icon={faUserPlus} text={pending ? "Loading..." : "Sign up"} submit buttonClassName="btn-green" className="text-white mt-6" disabled={pending} />
  );
}

export default function SignUpForm() {
  const [state, formAction] = useFormState(signUp, initialState);
  const hcaptchaRef = useRef<HCaptcha>(null);
  const [platformValue, setPlatformValue] = useState("")

  const searchParams = useSearchParams()

  const [username, setUsername] = useState(searchParams.get('username') ?? "")
  const [email, setEmail] = useState(searchParams.get('email') ?? "")
    
  useEffect(() => {
    if ((window.navigator as any).userAgentData) {
      const browser = (window.navigator as any).userAgentData.brands?.[0]?.brand ?? "Unknown browser";
      const platform = (window.navigator as any).userAgentData.platform ?? "unknown platform";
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
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">
        Set up a fresh account!
      </h1>
      <span className="text-base font-normal block mb-6">
        Welcome onboard! Get started by creating a new account.
      </span>
      <form action={formAction}>
        <input type="hidden" id="platform" name="platform" defaultValue={platformValue} required />
        <StyledInput icon={faUser} type="text" required name="username" placeholder="Username" id="usernameRegister" defaultValue={username} onChange={setUsername} message={state?.username} label="Username" />
        <StyledInput icon={faEnvelope} type="text" required name="email" placeholder="E-mail" id="usernameRegister" defaultValue={email} onChange={setEmail} message={state?.email} label="E-mail" />
        <StyledInput icon={faKey} type="password" required name="password" placeholder="Password" id="passwordRegister" message={state?.password} label="Password" />
        <StyledInput icon={faKey} type="password" required name="passwordConfirm" placeholder="Confirm password" id="passwordConfirmRegister" message={state?.passwordConfirm} label="Confirm password" />
        <div className="my-4">
          <label className="block mb-2">Confirm you are human<span className="text-color-warning">*</span></label>
          <HCaptcha
            sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
            ref={hcaptchaRef}
          />
          <FormMessage>{state.captcha}</FormMessage>
        </div>
        <Checkbox id="agree" name="agree" onChange={() => {}} className="mb-4" message={state.agree} required>I agree to <StyledLink href="https://simpictures.com/policies/privacy" withIcon isExternal>Privacy Policy</StyledLink> and <StyledLink href="https://simpictures.com/policies/terms" withIcon isExternal>Terms and Conditions</StyledLink></Checkbox>
        <Checkbox id="newsletter" name="newsletter" onChange={() => {}} className="mb-4">I would like to receive the newsletter (you can unsubscribe at any time)</Checkbox>
        <FormMessage>{state.result}</FormMessage>
        <div>
          <SubmitButton />
        </div>
      </form>
    </>
  );
}
