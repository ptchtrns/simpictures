"use client";

import { faKey, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import changePassword, { ChangePasswordState } from "@/app/actions/user/settings/changePassword";
import { Button } from "@/app/components/Button";
import Input from "@/app/components/Input";
import { useActionState } from "react";
import FormMessage from "@/app/components/FormMessage";

const initialState: ChangePasswordState = {
  oldPassword: "",
  newPassword: "",
  repeatNewPassword: "",
  error: "",
  message: "",
};

const ChangePassword = () => {
  const [state, formAction, isPending] = useActionState<
    ChangePasswordState,
    FormData
  >(changePassword, initialState);

  return (
    <div>
      <form
        action={formAction}
      >
        <Input
          label="Old password"
          message={state?.oldPassword}
          type="password"
          placeholder="Old password"
          id="oldPassword"
          name="oldPassword"
          icon={faKey}
        />
        <Input
          label="New password"
          message={state?.newPassword}
          type="password"
          placeholder="New password"
          id="newPassword"
          name="newPassword"
          icon={faKey}
        />
        <Input
          label="Repeat new password"
          message={state?.repeatNewPassword}
          type="password"
          placeholder="Repeat new password"
          id="repeatNewPassword"
          name="repeatNewPassword"
          icon={faKey}
        />
        { state.message && <FormMessage type="success" className="mt-2">{state.message}</FormMessage> }
        { state.error && <FormMessage type="error" className="mt-2">{state.error}</FormMessage> }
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
