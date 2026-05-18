import { Routes } from '@angular/router';

export const TEAMS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/teams-page/teams-page.component').then(
        (m) => m.TeamsPageComponent,
      ),
  },
];
