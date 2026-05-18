import { Routes } from '@angular/router';

export const INSIGHTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/insights-page/insights-page.component').then(
        (m) => m.InsightsPageComponent,
      ),
  },
];
