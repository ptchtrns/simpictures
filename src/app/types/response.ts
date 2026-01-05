export type FieldError = Record<string, string>;

export type ApiResponse<T = unknown> = {
    success: boolean;
    message?: string;
    data?: T;
    fieldErrors?: FieldError;
    nextCursor?: number;
    timestamp: string;
}
