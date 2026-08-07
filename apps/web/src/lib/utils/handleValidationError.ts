import { ZodError } from 'zod';

const handleValidationError = (
  error: unknown,
  allowedFields: readonly string[],
): { root?: string; fieldErrors?: Record<string, string> } => {
  const result: { root?: string; fieldErrors?: Record<string, string> } = {
    fieldErrors: {},
  };

  if (error instanceof ZodError) {
    for (const issue of error.issues) {
      const field = issue.path[0];
      if (typeof field === 'string' && allowedFields.includes(field)) {
        result.fieldErrors![field] = issue.message;
      } else if (issue.path.length === 0) {
        result.root = issue.message;
      }
    }

    if (Object.keys(result.fieldErrors!).length === 0) {
      delete result.fieldErrors;
    }
  } else {
    result.root = 'An unexpected error occurred during validation.';
    console.error(error);
  }

  return result;
};

export default handleValidationError;
