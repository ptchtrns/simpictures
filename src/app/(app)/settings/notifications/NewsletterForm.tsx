"use client";

import updateNewsletterPreference from "@/app/actions/user/settings/updateNewsletterPreference";
import Checkbox from "@/app/components/styledComponents/Checkbox";
import handleSubmit from "@/lib/submitWrapper";
import { ChangeEvent, useActionState, useEffect, useState } from "react";

const NewsletterForm = ({ newsletter }: { newsletter: boolean }) => {
  const initialState = {
    message: "",
  };

  const [disabled, setDisabled] = useState(false);

  const [state, formAction, isPending] = useActionState(
    updateNewsletterPreference,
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
        id="newsletter"
        name="newsletter"
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          e.target.form?.requestSubmit()
        }
        className="my-4"
        checked={newsletter}
        message={state.message}
        disabled={disabled}
      >
        I would like to receive the newsletter and stay informed about the
        latest news.
      </Checkbox>
    </form>
  );
};

export default NewsletterForm;
