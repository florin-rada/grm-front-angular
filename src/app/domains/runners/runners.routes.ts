import { Routes } from '@angular/router';

export const RUNNERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/runners-page/runners-page.component').then(
        (m) => m.RunnersPageComponent
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./pages/runner-detail-page/runner-detail-page.component').then(
        (m) => m.RunnerDetailPageComponent
      ),
  },
];
