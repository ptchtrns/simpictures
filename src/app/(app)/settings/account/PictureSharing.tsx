"use client";

import updatePictureSharingPreference from "@/app/actions/user/settings/updatePictureSharingPreferences";
import Checkbox from "@/app/components/styledComponents/Checkbox";
import handleSubmit from "@/lib/submitWrapper";
import { ChangeEvent, useActionState, useEffect, useState } from "react";

const PictureSharingForm = ({ sharing }: { sharing: boolean }) => {
  const initialState = {
    message: "",
  };

  const [disabled, setDisabled] = useState(false);

  const [state, formAction, isPending] = useActionState(
    updatePictureSharingPreference,
    initialState,
  );

  useEffect(() => {
    if (!isPending) {
      const timer = setTimeout(() => setDisabled(false), 3000);
      return () => clearTimeout(timer);
    } else setDisabled(true);
  }, [isPending, setDisabled]);

  return (
    <form onSubmit={(e) => handleSubmit(e, formAction)}>
      <Checkbox
        id="sharing"
        name="sharing"
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          e.target.form?.requestSubmit()
        }
        className="my-4"
        checked={sharing}
        message={state.message}
        disabled={disabled}
      >
        I allow SimPictures to share my pictures on social media accounts
        without requiring advance permission, even if the picture has All Rights
        Reserved License.
      </Checkbox>
    </form>
  );
};

export default PictureSharingForm;
