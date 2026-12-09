import { describe, it, expect } from 'vitest';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, errorMessage } from './api-error';

describe('ApiError', () => {
  it('fromHttpError reads envelope', () => {
    const e = ApiError.fromHttpError(
      new HttpErrorResponse({ status: 409, error: { error: { code: 'conflict', message: 'team exists' } } }),
    );
    expect(e.status).toBe(409);
    expect(e.code).toBe('conflict');
    expect(e.message).toBe('team exists');
  });

  it('fromHttpError status 0 -> network', () => {
    const e = ApiError.fromHttpError(new HttpErrorResponse({ status: 0 }));
    expect(e.code).toBe('network');
    expect(e.message).toBe('Cannot reach the server. Check your connection.');
  });

  it('fromBlobHttpError parses JSON blob', async () => {
    const blob = new Blob([
      '{"error":{"code":"validation_failed","message":"export exceeds 100000 rows; narrow the filter"}}',
    ]);
    const e = await ApiError.fromBlobHttpError(new HttpErrorResponse({ status: 422, error: blob }));
    expect(e.code).toBe('validation_failed');
    expect(e.message).toBe('export exceeds 100000 rows; narrow the filter');
  });

  it('errorMessage falls back', () => {
    expect(errorMessage(new ApiError(500, 'internal', 'boom'))).toBe('boom');
    expect(errorMessage('x')).toBe('Unexpected error');
  });
});
