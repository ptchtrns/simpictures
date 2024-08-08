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
import resetPassword from "@/app/actions/auth/resetPassword";
import StyledInput from "@/app/components/styledComponents/StyledInput";


function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <div className="block relative my-4">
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

export default function NewPasswordForm({resetKey, email} : {resetKey: string, email: string}){

  let initialState: any = {
    newPassword: "",
    repeatNewPassword: "",
    result: ""
  }

  const [state, formAction] = useFormState(resetPassword, initialState);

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
        You can now set a new password to your account.
      </span>
      <form action={formAction}>
        <input type="hidden" name="resetKey" defaultValue={resetKey} />
        <input type="hidden" name="email" defaultValue={email} />
        <div className="mt-2">
          <label htmlFor="newPassword">
            New password
          </label>
          <StyledInput icon={faKey} type="password" placeholder="New password" id="newPassword" name="newPassword" required={true} maxLength={100} message={state?.newPassword} />
        </div>
        <div className="mt-2">
          <label htmlFor="repeatNewPassword">
            Repeat new password
          </label>
          <StyledInput icon={faKey} type="password" placeholder="Confirm password" id="repeatNewPassword" name="repeatNewPassword" required={true} maxLength={100} message={state?.repeatNewPassword} />
          <p aria-live="polite" className="text-red">{state?.result}</p>
        </div>
        <SubmitButton />
      </form>
    </>
    )
}