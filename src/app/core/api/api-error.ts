import { HttpErrorResponse } from '@angular/common/http';
import { ErrorCode } from './api.types';

const NETWORK_MESSAGE = 'Cannot reach the server. Check your connection.';

interface Envelope {
  error?: { code?: string; message?: string };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode | 'network' | 'unknown',
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static fromHttpError(err: HttpErrorResponse): ApiError {
    if (err.status === 0) {
      return new ApiError(0, 'network', NETWORK_MESSAGE);
    }
    return ApiError.fromBody(err.status, err.error, err.statusText);
  }

  static async fromBlobHttpError(err: HttpErrorResponse): Promise<ApiError> {
    if (err.status === 0) {
      return new ApiError(0, 'network', NETWORK_MESSAGE);
    }
    let body: unknown;
    try {
      body = JSON.parse(await (err.error as Blob).text());
    } catch {
      body = null;
    }
    return ApiError.fromBody(err.status, body, err.statusText);
  }

  private static fromBody(status: number, body: unknown, statusText: string): ApiError {
    const e = (body as Envelope | null)?.error;
    if (e && typeof e.message === 'string') {
      return new ApiError(status, (e.code as ErrorCode) ?? 'unknown', e.message);
    }
    return new ApiError(status, 'unknown', statusText || `Request failed (${status})`);
  }
}

/**
 * True when a page should toast a failure itself. The interceptor already toasts status 0, 5xx
 * and 412 (and redirects on 401), so only the remaining 4xx would otherwise go unreported.
 */
export function needsLocalToast(err: unknown): boolean {
  if (!(err instanceof ApiError)) return true;
  return err.status >= 400 && err.status < 500 && err.status !== 401 && err.status !== 412;
}

export function errorMessage(err: unknown, fallback = 'Unexpected error'): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
