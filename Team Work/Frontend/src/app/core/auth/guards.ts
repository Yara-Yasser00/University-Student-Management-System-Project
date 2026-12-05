import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, RedirectFunction, Router } from '@angular/router';
import { UserRole } from '../../models';
import { AuthService } from './auth.service';
import { roleHome } from './role-home';

export const authGuard: CanActivateFn & CanMatchFn = () => {
  return inject(AuthService).hasValidSession() ? true : inject(Router).parseUrl('/login');
};

export function roleGuard(role: UserRole): CanMatchFn {
  return () => inject(AuthService).role() === role;
}

export const homeRedirect: RedirectFunction = () => {
  const auth = inject(AuthService);
  const currentRole = auth.role();
  return auth.hasValidSession() && currentRole ? roleHome(currentRole) : '/login';
};
