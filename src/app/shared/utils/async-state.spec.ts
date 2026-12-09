import { describe, it, expect } from 'vitest';
import { of, throwError, toArray, firstValueFrom } from 'rxjs';
import { ApiError } from '../../core/api/api-error';
import { toAsyncData } from './async-state';

describe('toAsyncData', () => {
  it('emits loading then success', async () => {
    const out = await firstValueFrom(toAsyncData(of(5)).pipe(toArray()));
    expect(out).toEqual([
      { state: 'loading', data: null, error: null },
      { state: 'success', data: 5, error: null },
    ]);
  });

  it('maps errors to the error message without erroring', async () => {
    const out = await firstValueFrom(
      toAsyncData(throwError(() => new ApiError(404, 'not_found', 'runner not found'))).pipe(toArray()),
    );
    expect(out[out.length - 1]).toEqual({ state: 'error', data: null, error: 'runner not found' });
  });
});
