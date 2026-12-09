import { Routes } from '@angular/router';
import { teamAccessGuard } from '../../core/guards/team-access.guard';

export const TEAMS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/teams-page/teams-page.component').then((m) => m.TeamsPageComponent),
  },
  {
    path: ':id',
    canActivate: [teamAccessGuard],
    loadComponent: () =>
      import('./pages/team-detail-page/team-detail-page.component').then(
        (m) => m.TeamDetailPageComponent,
      ),
  },
];
