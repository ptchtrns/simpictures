import { z } from 'zod';

// Page number in the URL of a data page, the first one if missing or invalid.
export const pageParamSchema = z.coerce.number().int().positive().catch(1);
