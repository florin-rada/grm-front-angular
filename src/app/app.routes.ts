import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell/shell.component';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Redirect root to dashboard
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },

  // Unauthenticated routes
  {
    path: 'auth',
    loadChildren: () =>
      import('./domains/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // Authenticated shell — authGuard protects all children
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./domains/dashboard/dashboard.routes').then(
            (m) => m.DASHBOARD_ROUTES,
          ),
      },
      {
        path: 'runners',
        loadChildren: () =>
          import('./domains/runners/runners.routes').then(
            (m) => m.RUNNERS_ROUTES,
          ),
      },
      {
        path: 'costs',
        loadChildren: () =>
          import('./domains/costs/costs.routes').then((m) => m.COSTS_ROUTES),
      },
      {
        path: 'insights',
        loadChildren: () =>
          import('./domains/insights/insights.routes').then(
            (m) => m.INSIGHTS_ROUTES,
          ),
      },
      {
        path: 'reports',
        loadChildren: () =>
          import('./domains/reports/reports.routes').then(
            (m) => m.REPORTS_ROUTES,
          ),
      },
      {
        path: 'settings',
        loadChildren: () =>
          import('./domains/settings/settings.routes').then(
            (m) => m.SETTINGS_ROUTES,
          ),
      },
      {
        path: 'teams',
        loadChildren: () =>
          import('./domains/teams/teams.routes').then((m) => m.TEAMS_ROUTES),
      },
    ],
  },

  // Catch-all
  { path: '**', redirectTo: '/dashboard' },
];
