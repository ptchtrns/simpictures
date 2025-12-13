import { ZodError } from "zod";

// prettier-ignore
const handleValidationError = (
  error: unknown,
  newState: Record<string, unknown>,
): any => { /* eslint-disable-line @typescript-eslint/no-explicit-any */
  if (error instanceof ZodError) {
    // Handle validation errors
    error.issues.forEach((err) => {
      const field = err.path[0];
      if (typeof field === "string" || typeof field === "number") {
        newState[field] = err.message; // Dynamically adding or updating properties of `newState`
      }
    });
    console.log(error);
  } else {
    newState.message = "An unexpected error occurred during validation.";
    console.log(error);
  }

  return { ...newState };
};

export default handleValidationError;
