import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { APP_PATHS } from '../config/app-paths';
import { AuthService } from '../services/auth.service';

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService)
    .ensureSession()
    .pipe(
      map((authenticated) => (authenticated ? router.createUrlTree([APP_PATHS.dashboard]) : true)),
      catchError(() => of(true)),
    );
};
