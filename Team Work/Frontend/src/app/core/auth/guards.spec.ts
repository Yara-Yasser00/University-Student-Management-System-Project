import { EnvironmentInjector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanMatchFn, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree, provideRouter } from '@angular/router';
import { UserRole } from '../../models';
import { AuthService } from './auth.service';
import { authGuard, homeRedirect, roleGuard } from './guards';

describe('guards', () => {
  let valid: boolean;
  const role = signal<UserRole | null>(null);
  const route = {} as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;

  beforeEach(() => {
    valid = false;
    role.set(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { hasValidSession: () => valid, role } },
      ],
    });
  });

  function run<T>(fn: () => T): T {
    return runInInjectionContext(TestBed.inject(EnvironmentInjector), fn);
  }
  function url(result: unknown): string {
    return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : String(result);
  }
  function signInAs(next: UserRole): void {
    valid = true;
    role.set(next);
  }

  describe('authGuard', () => {
    it('redirects to /login when signed out or expired', () => {
      expect(url(run(() => authGuard(route, state)))).toBe('/login');
    });
    it('allows a valid session', () => {
      signInAs('Student');
      expect(run(() => authGuard(route, state))).toBe(true);
    });
  });

  describe('roleGuard (canMatch)', () => {
    const matchRoute = {} as Route;
    const segments: UrlSegment[] = [];
    const snapshot = {} as Parameters<CanMatchFn>[2];
    it('does not match when signed out', () => {
      expect(run(() => roleGuard('Student')(matchRoute, segments, snapshot))).toBe(false);
    });
    it('matches the signed-in role', () => {
      signInAs('Instructor');
      expect(run(() => roleGuard('Instructor')(matchRoute, segments, snapshot))).toBe(true);
    });
    it('F2.6 (A2): lets the University Admin in by role alone (its permissions answer is [])', () => {
      signInAs('UniversityAdmin');
      expect(run(() => authGuard(route, state))).toBe(true);
      expect(run(() => roleGuard('UniversityAdmin')(matchRoute, segments, snapshot))).toBe(true);
    });
    it.each(['Student', 'Instructor', 'CollegeAdmin', 'UniversityAdmin'] as const)('does not match another role for a %s (no redirect)', (current) => {
      signInAs(current);
      const other: UserRole = current === 'Student' ? 'Instructor' : 'Student';
      expect(run(() => roleGuard(other)(matchRoute, segments, snapshot))).toBe(false);
    });
  });

  describe('homeRedirect', () => {
    it('goes to /login when signed out and to the home when signed in', () => {
      expect(run(() => homeRedirect({} as Parameters<typeof homeRedirect>[0]))).toBe('/login');
      signInAs('UniversityAdmin');
      expect(run(() => homeRedirect({} as Parameters<typeof homeRedirect>[0]))).toBe('/admin/system/dashboard');
    });
  });
});
