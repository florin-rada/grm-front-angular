import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { APP_PATHS } from '../config/app-paths';
import { TeamMembershipService } from '../services/team-membership.service';

export const teamAccessGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const toTeams = () => router.createUrlTree([APP_PATHS.teams]);
  const id = Number(route.paramMap.get('id'));
  return inject(TeamMembershipService)
    .load()
    .pipe(
      map((teams) =>
        Number.isInteger(id) && teams.some((t) => t.team?.id === id) ? true : toTeams(),
      ),
      catchError(() => of(toTeams())),
    );
};
