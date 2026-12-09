import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { SessionStore } from '../services/session.store';

// TEMPORARY (Task 5 rewrites this): admin-only check based on the session user.
export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const session = inject(SessionStore);
  const router = inject(Router);
  const requiredRole = route.data['role'] as string | undefined;

  if (!requiredRole || session.user()?.is_admin === true) {
    return true;
  }

  router.navigate(['/dashboard']);
  return false;
};
