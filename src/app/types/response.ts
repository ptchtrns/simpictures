export type FieldError = Record<string, string>;

export type ApiResponse<T = unknown> = {
    success: boolean;
    message?: string;
    data?: T;
    fieldErrors?: FieldError;
    cursor?: number;
    more?: boolean;
    timestamp: string;
}
