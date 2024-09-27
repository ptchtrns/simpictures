"use client"

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useFormState, useFormStatus } from "react-dom"

import {
  faKey,
  faFloppyDisk,
} from "@fortawesome/free-solid-svg-icons";
import changePassword from "@/app/actions/user/settings/changePassword";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import { useEffect, useState } from "react";

function SubmitButton() {
  const { pending } = useFormStatus();

  return(
    <>
      <StyledButton icon={faFloppyDisk} submit={true} text={pending ? "Saving..." : "Save"} disabled={pending} className="text-white mt-6" buttonClassName="btn-blue" />
    </>
  )
}

const initialState: any = {
  oldPassword: "",
  newPassword: "",
  repeatNewPassword: "",
  result: "",
}

const ChangePassword = () => {
  const [state, formAction] = useFormState<any, FormData>(changePassword, initialState);
  const [oldPassword, setOldPassword] = useState<string>("")
  const [newPassword, setNewPassword] = useState<string>("")
  const [repeatNewPassword, setRepeatNewPassword] = useState<string>("")

  useEffect(() => {
    setOldPassword("")
    setNewPassword("")
    setRepeatNewPassword("")
  }, [state])

  return(
    <div>
      <form action={formAction}>
        <StyledInput label="Old password" message={state?.oldPassword} type="password" placeholder="Old password" id="oldPassword" name="oldPassword" icon={faKey} value={oldPassword} onChange={(value: string) => setOldPassword(value)} />
        <StyledInput label="New password" message={state?.newPassword} type="password" placeholder="New password" id="newPassword" name="newPassword" icon={faKey} value={newPassword} onChange={(value: string) => setNewPassword(value)} />
        <StyledInput label="Repeat new password" message={state?.repeatNewPassword} type="password" placeholder="Repeat new password" id="repeatNewPassword" name="repeatNewPassword" icon={faKey} value={repeatNewPassword} onChange={(value: string) => setRepeatNewPassword(value)} />
        <p aria-live="polite" className={state?.result === "success" ? `text-green` : `text-color-warning`}>{state?.result === "success" ? "Password has been successfully changed!" : state?.result }</p>
        <SubmitButton />
      </form>
    </div>
  )
}

export default ChangePassword