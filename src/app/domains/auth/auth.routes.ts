import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login-page/login-page.component').then(
        (m) => m.LoginPageComponent,
      ),
  },
  {
    path: 'callback',
    loadComponent: () =>
      import('./pages/callback-page/callback-page.component').then(
        (m) => m.CallbackPageComponent,
      ),
  },
];
