import { HttpErrorResponse, HttpEvent, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, catchError, filter, from, of, retry, switchMap, take, throwError, timer } from 'rxjs';
import { APP_PATHS } from '../config/app-paths';
import { ApiError } from '../api/api-error';
import { SKIP_AUTH_REDIRECT, SKIP_ERROR_TOAST } from '../api/http-context';
import { NotificationService } from '../services/notification.service';
import { SessionStore } from '../services/session.store';

const RETRY_STATUSES = new Set([0, 502, 503, 504]);
const MAX_RETRIES = 2;
const RETRY_BASE_MS = 500;
const PAT_ACTION = { label: 'Open settings', link: APP_PATHS.settingsTab('gitlab') };
const PAT_HINT = 'Add a GitLab personal access token in Settings → GitLab access.';

/** Dependency-free holder so parallel 401s trigger a single login redirect. */
@Injectable({ providedIn: 'root' })
class RedirectState {
  redirecting = false;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionStore);
  const notifications = inject(NotificationService);
  const router = inject(Router);
  const state = inject(RedirectState);

  const handle = (e: ApiError): void => {
    if (e.status === 401) {
      if (req.context.get(SKIP_AUTH_REDIRECT)) return;
      session.clear();
      if (!state.redirecting && !router.url.startsWith('/auth')) {
        state.redirecting = true;
        router.events
          .pipe(
            filter((ev) => ev instanceof NavigationEnd),
            take(1),
          )
          .subscribe(() => (state.redirecting = false));
        void router.navigate(['/auth/login'], { queryParams: { returnUrl: router.url } });
      }
      return;
    }
    if (req.context.get(SKIP_ERROR_TOAST)) return;
    if (e.status === 412) {
      notifications.error(PAT_HINT, undefined, PAT_ACTION);
    } else if (e.status === 0 || e.status >= 500) {
      notifications.error(e.message);
    }
  };

  let source: Observable<HttpEvent<unknown>> = next(req);
  if (req.method === 'GET') {
    source = source.pipe(
      retry({
        count: MAX_RETRIES,
        delay: (err: unknown, attempt: number) =>
          err instanceof HttpErrorResponse && RETRY_STATUSES.has(err.status)
            ? timer(RETRY_BASE_MS * attempt)
            : throwError(() => err),
      }),
    );
  }

  return source.pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);
      const converted = err.error instanceof Blob
        ? from(ApiError.fromBlobHttpError(err))
        : of(ApiError.fromHttpError(err));
      return converted.pipe(
        switchMap((apiError) => {
          handle(apiError);
          return throwError(() => apiError);
        }),
      );
    }),
  );
};
