/**
 * API and service result types.
 * Use for Firebase, external APIs, and repository responses.
 */

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; code?: string };

export type ServiceResult<T> = ApiResult<T>;

export function success<T>(data: T): ApiResult<T> {
  return { success: true, data };
}

export function failure(error: string, code?: string): ApiResult<never> {
  return { success: false, error, code };
}
