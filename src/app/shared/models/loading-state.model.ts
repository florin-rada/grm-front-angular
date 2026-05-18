export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface AsyncData<T> {
  state: LoadingState;
  data: T | null;
  error: string | null;
}

export function asyncIdle<T>(): AsyncData<T> {
  return { state: 'idle', data: null, error: null };
}

export function asyncLoading<T>(): AsyncData<T> {
  return { state: 'loading', data: null, error: null };
}

export function asyncSuccess<T>(data: T): AsyncData<T> {
  return { state: 'success', data, error: null };
}

export function asyncError<T>(error: string): AsyncData<T> {
  return { state: 'error', data: null, error };
}
