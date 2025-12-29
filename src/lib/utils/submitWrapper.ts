import { startTransition, SyntheticEvent } from "react";

/**
 * Using this, the form will not reset after submit
 * @param event
 * @param formAction
 */

const handleSubmit = (
  event: SyntheticEvent<HTMLFormElement>,
  formAction: (payload: FormData) => void,
) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  startTransition(() => formAction(formData));
};

export default handleSubmit;
