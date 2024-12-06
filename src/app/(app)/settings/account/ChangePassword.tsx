"use client";

import { faKey, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import changePassword from "@/app/actions/user/settings/changePassword";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import { ChangeEvent, useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import handleSubmit from "@/lib/submitWrapper";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <>
      <StyledButton
        icon={faFloppyDisk}
        submit={true}
        text={pending ? "Changing..." : "Change password"}
        disabled={pending}
        className="text-white mt-6"
        buttonClassName="btn-blue"
      />
    </>
  );
}

type ChangePasswordState = {
  oldPassword: string;
  newPassword: string;
  repeatNewPassword: string;
  result: string;
};

const initialState: ChangePasswordState = {
  oldPassword: "",
  newPassword: "",
  repeatNewPassword: "",
  result: "",
};

const ChangePassword = () => {
  const [state, formAction] = useActionState<ChangePasswordState, FormData>(
    changePassword,
    initialState,
  );
  const [oldPassword, setOldPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [repeatNewPassword, setRepeatNewPassword] = useState<string>("");

  useEffect(() => {
    setOldPassword("");
    setNewPassword("");
    setRepeatNewPassword("");
  }, [state]);

  return (
    <div>
      <form
        onSubmit={(e) => {
          handleSubmit(e, formAction);
        }}
      >
        <StyledInput
          label="Old password"
          message={state?.oldPassword}
          type="password"
          placeholder="Old password"
          id="oldPassword"
          name="oldPassword"
          icon={faKey}
          value={oldPassword}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setOldPassword(e.target.value)
          }
        />
        <StyledInput
          label="New password"
          message={state?.newPassword}
          type="password"
          placeholder="New password"
          id="newPassword"
          name="newPassword"
          icon={faKey}
          value={newPassword}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setNewPassword(e.target.value)
          }
        />
        <StyledInput
          label="Repeat new password"
          message={state?.repeatNewPassword}
          type="password"
          placeholder="Repeat new password"
          id="repeatNewPassword"
          name="repeatNewPassword"
          icon={faKey}
          value={repeatNewPassword}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setRepeatNewPassword(e.target.value)
          }
        />
        <p
          aria-live="polite"
          className={
            state?.result === "success" ? `text-green` : `text-color-warning`
          }
        >
          {state?.result === "success"
            ? "Password has been successfully changed!"
            : state?.result}
        </p>
        <SubmitButton />
      </form>
    </div>
  );
};

export default ChangePassword;
