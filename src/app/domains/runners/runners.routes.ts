import { Routes } from '@angular/router';

export const RUNNERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/runners-page/runners-page.component').then(
        (m) => m.RunnersPageComponent
      ),
  },
];
