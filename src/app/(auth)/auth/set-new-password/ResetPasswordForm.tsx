"use client";

import { faAngleRight, faKey } from "@fortawesome/free-solid-svg-icons";
import resetPassword from "@/app/actions/auth/resetPassword";
import Input from "@/components/common/Input";
import AuthBackButton from "../AuthBackButton";
import { Button } from "@/components/common/Button";
import { useActionState } from "react";
import handleSubmit from "@/lib/utils/submitWrapper";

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

  const [state, formAction, isPending] = useActionState(
    resetPassword,
    initialState,
  );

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
        <Input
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
        <Input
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
        <p aria-live="polite" className="text-sp-red-400">
          {state?.result}
        </p>
        <Button
          icon={faAngleRight}
          text={isPending ? "Loading..." : "Reset"}
          submit
          variant="blue"
          className="mt-6 w-full"
          disabled={isPending}
        />
      </form>
    </>
  );
}
