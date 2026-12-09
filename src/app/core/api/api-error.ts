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
    let body: unknown = null;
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

export function errorMessage(err: unknown, fallback = 'Unexpected error'): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
