import { ApiResponse } from "@/app/types/response";

export function createResponse<T>(data?: T, message?: string, cursor?: number, more?: boolean, success = true) {
    return {
        success,
        message,
        data,
        cursor,
        more,
        timestamp: new Date().toISOString(),
    } as ApiResponse<T>;
}

export function createErrorResponse(
    message?: string,
    fieldErrors?: Record<string, string>,
) {
    return {
    success: false,
    message,
    fieldErrors,
    timestamp: new Date().toISOString(),
    } as ApiResponse<null>;
}
