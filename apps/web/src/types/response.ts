export type FieldError = Record<string, string>;

export type ApiResponse<T = unknown> = {
  message?: string;
  data?: T;
  fieldErrors?: FieldError;
  cursor?: number;
  more?: boolean;
};
