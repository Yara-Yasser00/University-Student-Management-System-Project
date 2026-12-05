import { Routes } from '@angular/router';
import { authGuard, homeRedirect } from './core/auth/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: homeRedirect },
  { path: 'login', loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage) },
  {
    path: '',
    canMatch: [authGuard],
    loadChildren: () => import('./layout/portal.routes').then((m) => m.PORTAL_ROUTES),
  },
];
