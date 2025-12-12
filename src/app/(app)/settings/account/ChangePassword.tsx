"use client";

import { faKey, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import changePassword from "@/app/actions/user/settings/changePassword";
import { Button } from "@/app/components/Button";
import Input from "@/app/components/Input";
import { ChangeEvent, useActionState, useEffect, useState } from "react";
import handleSubmit from "@/lib/submitWrapper";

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
  const [state, formAction, isPending] = useActionState<
    ChangePasswordState,
    FormData
  >(changePassword, initialState);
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
        <Input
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
        <Input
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
        <Input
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
            state?.result === "success"
              ? `text-sp-green-400`
              : `dark:text-sp-red-400 text-sp-red-400`
          }
        >
          {state?.result === "success"
            ? "Password has been successfully changed!"
            : state?.result}
        </p>
        <Button
          icon={faFloppyDisk}
          submit={true}
          text={isPending ? "Changing..." : "Change password"}
          disabled={isPending}
          className="mt-6"
          variant="blue"
        />
      </form>
    </div>
  );
};

export default ChangePassword;
