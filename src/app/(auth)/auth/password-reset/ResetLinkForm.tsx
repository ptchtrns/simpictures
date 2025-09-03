"use client";

import sendResetLink from "@/app/actions/auth/sendResetLink";
import { faAngleRight, faEnvelope } from "@fortawesome/free-solid-svg-icons";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import FormMessage from "@/app/components/FormMessage";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { useActionState, useEffect, useRef } from "react";
import AuthBackButton from "../AuthBackButton";
import handleSubmit from "@/lib/submitWrapper";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";

export default function ResetLinkForm() {
  const initialState = {
    email: "",
    captcha: "",
    result: "",
  };

  const [state, formAction, isPending] = useActionState(
    sendResetLink,
    initialState,
  );

  const hcaptchaRef = useRef<HCaptcha>(null);

  useEffect(() => {
    if (hcaptchaRef.current) {
      hcaptchaRef.current.resetCaptcha();
    }
  }, [state]);

  return (
    <>
      <AuthBackButton href="/auth/sign-in" />
      <h1 className="text-3xl font-extrabold block mb-2">Password reset</h1>
      <span className="text-base font-normal block mb-6">
        You will get a link on your email to reset your password.
      </span>
      <form
        onSubmit={(e) => {
          handleSubmit(e, formAction);
        }}
      >
        <div className="mt-2">
          <StyledInput
            icon={faEnvelope}
            type="text"
            placeholder="E-mail"
            id="email"
            name="email"
            required={true}
            maxLength={100}
            message={state?.email}
            label="E-mail"
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2">
            Confirm you are human<span className="text-color-warning">*</span>
          </label>
          <HCaptcha
            sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
            ref={hcaptchaRef}
          />
          <FormMessage>{state.captcha}</FormMessage>
        </div>
        <div>
          <StyledButton
            icon={faAngleRight}
            text={isPending ? "Loading..." : "Reset"}
            buttonClassName="btn-blue"
            className="text-white inline-block ml-2"
            submit
            disabled={isPending}
          />
        </div>

        <div>
          <p aria-live="polite" className="text-sp-red-400">
            {state?.result}
          </p>
        </div>
      </form>
    </>
  );
}
