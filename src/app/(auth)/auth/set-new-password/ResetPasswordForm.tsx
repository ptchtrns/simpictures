"use client";

import { useFormStatus } from "react-dom";
import { faAngleRight, faKey } from "@fortawesome/free-solid-svg-icons";
import resetPassword from "@/app/actions/auth/resetPassword";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import AuthBackButton from "../AuthBackButton";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { useActionState } from "react";
import handleSubmit from "@/lib/submitWrapper";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <StyledButton
      icon={faAngleRight}
      text={pending ? "Loading..." : "Reset"}
      submit
      buttonClassName="btn-blue"
      className="text-white mt-6"
      disabled={pending}
    />
  );
}

export default function NewPasswordForm({
  resetKey,
  email,
}: {
  resetKey: string;
  email: string;
}) {
  const initialState = {
    newPassword: "",
    repeatNewPassword: "",
    result: "",
  };

  const [state, formAction] = useActionState(resetPassword, initialState);

  return (
    <>
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">Password reset</h1>
      <span className="text-base font-normal block mb-6">
        You can now set a new password to your account.
      </span>
      <form
        onSubmit={(e) => {
          handleSubmit(e, formAction);
        }}
      >
        <input type="hidden" name="resetKey" defaultValue={resetKey} />
        <input type="hidden" name="email" defaultValue={email} />
        <StyledInput
          icon={faKey}
          type="password"
          placeholder="New password"
          id="newPassword"
          name="newPassword"
          required={true}
          maxLength={100}
          message={state?.newPassword}
          label="New password"
        />
        <StyledInput
          icon={faKey}
          type="password"
          placeholder="Confirm password"
          id="repeatNewPassword"
          name="repeatNewPassword"
          required={true}
          maxLength={100}
          message={state?.repeatNewPassword}
          label="Repeat new password"
        />
        <p aria-live="polite" className="text-red">
          {state?.result}
        </p>
        <SubmitButton />
      </form>
    </>
  );
}
