import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Attaches `withCredentials: true` to every outgoing request so that the
 * browser automatically includes the session cookie set by the backend.
 * No Authorization header is used — authentication is fully cookie-based.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req.clone({ withCredentials: true }));
};
