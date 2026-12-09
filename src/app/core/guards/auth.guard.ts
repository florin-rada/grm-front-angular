import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { APP_PATHS } from '../config/app-paths';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  const toLogin = () => router.createUrlTree([APP_PATHS.login], { queryParams: { returnUrl: state.url } });
  return inject(AuthService)
    .ensureSession()
    .pipe(
      map((ok) => (ok ? true : toLogin())),
      catchError(() => of(toLogin())),
    );
};
