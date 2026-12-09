import { Observable, catchError, map, of, startWith } from 'rxjs';
import { errorMessage } from '../../core/api/api-error';
import {
  AsyncData,
  asyncError,
  asyncLoading,
  asyncSuccess,
} from '../models/loading-state.model';

/** Wraps a request as loading -> success | error. Never errors itself. */
export function toAsyncData<T>(source: Observable<T>): Observable<AsyncData<T>> {
  return source.pipe(
    map((data) => asyncSuccess(data)),
    catchError((err: unknown) => of(asyncError<T>(errorMessage(err)))),
    startWith(asyncLoading<T>()),
  );
}
