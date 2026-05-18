import { CanActivateFn } from '@angular/router';

export const teamAccessGuard: CanActivateFn = () => {
  // TODO: Implement team-level access validation when backend contract is defined.
  console.warn('team-access guard: not yet implemented, allowing through');
  return true;
};
