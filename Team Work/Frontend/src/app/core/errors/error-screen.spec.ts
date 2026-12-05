import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { App } from '../../app';
import { PortalShell } from '../../layout/portal-shell';
import { ApiError, CurrentUser } from '../../models';
import { ErrorScreen } from '../../shared/error-screen/error-screen';
import { AuthService, SESSION_STORAGE_KEY, StoredSession } from '../auth/auth.service';
import { AppErrorHandler } from './app-error-handler';
import { ErrorScreenService } from './error-screen.service';

let failuresLeft = 0;

@Component({ selector: 'app-test-boom', template: '<p data-testid="text-boom">{{ value() }}</p>' })
class BoomPage {
  value(): string {
    if (failuresLeft > 0) {
      failuresLeft--;
      throw new Error('Boom while rendering');
    }
    return 'Boom page recovered';
  }
}

@Component({ selector: 'app-test-ok', template: '<div class="portal-content"><p data-testid="text-ok">Other page</p></div>' })
class OkPage {}

const student: CurrentUser = { loginID: 'ST-2021-0842', role: 'Student', personID: 1, nameEn: 'Mariam Khaled Hassan', email: 'm@hurghada.edu', collegeCode: 'FCAI' };

describe('error screen (D26)', () => {
  beforeAll(async () => {
    await Promise.all([import('../../shared/error-screen/error-screen'), import('../../layout/portal-shell')]);
  }, 60_000);

  let http: HttpTestingController;
  let logged: ReturnType<typeof vi.spyOn>;

  function setup(routes: Routes): void {
    TestBed.configureTestingModule({
      rethrowApplicationErrors: false,
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        { provide: ErrorHandler, useClass: AppErrorHandler },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  }

  async function signInStudent(): Promise<void> {
    const session: StoredSession = { token: 't', expiresAt: new Date(Date.now() + 3_600_000).toISOString(), user: student };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    const restoring = TestBed.inject(AuthService).restoreSession();
    http.expectOne('/api/me/permissions').flush([]);
    await restoring;
  }

  async function settle(fixture: { whenStable(): Promise<unknown> }): Promise<void> {
    for (let i = 0; i < 4; i++) {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  beforeEach(() => {
    localStorage.clear();
    failuresLeft = 0;
    logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    http.verify();
    localStorage.clear();
    logged.mockRestore();
  });

  describe('signed in (inside the shell)', () => {
    async function openShellAt(url: string) {
      setup([{ path: '', component: PortalShell, children: [{ path: 'boom', component: BoomPage }, { path: 'ok', component: OkPage }] }]);
      await signInStudent();
      const fixture = TestBed.createComponent(App);
      const router = TestBed.inject(Router);
      fixture.autoDetectChanges();
      await router.navigateByUrl(url);
      await settle(fixture);
      for (const request of http.match('/api/notifications')) request.flush([]);
      await settle(fixture);
      return { fixture, element: fixture.nativeElement as HTMLElement, router };
    }

    it('shows the error screen in the content area and keeps the shell', async () => {
      failuresLeft = 1;
      const { element } = await openShellAt('/boom');
      const screen = element.querySelector('.portal-shell .portal-main .portal-content [data-testid="page-error"]');
      expect(screen).not.toBeNull();
      expect(screen?.classList.contains('missing-page')).toBe(true);
      expect(screen?.querySelector('.eyebrow')?.textContent).toBe('Something went wrong');
      expect(screen?.querySelector('h1.serif-heading')?.textContent).toBe('This page hit an error.');
      expect(screen?.textContent).toContain('The rest of the portal is still running. Try again, or use the navigation to open another page.');
      expect(element.querySelector('.portal-sidebar')).not.toBeNull();
      expect(element.querySelector('.portal-header')).not.toBeNull();
      expect(element.querySelector('[data-testid="text-boom"]')).toBeNull();
      expect(logged).toHaveBeenCalled();
    });

    it('Try again clears the screen and loads the same page again', async () => {
      failuresLeft = 1;
      const { fixture, element } = await openShellAt('/boom');
      element.querySelector<HTMLButtonElement>('[data-testid="button-error-retry"]')!.click();
      await settle(fixture);
      expect(element.querySelector('[data-testid="page-error"]')).toBeNull();
      expect(element.querySelector('[data-testid="text-boom"]')?.textContent).toBe('Boom page recovered');
    });

    it('a route change clears the screen and opens the new page', async () => {
      failuresLeft = 1;
      const { fixture, element, router } = await openShellAt('/boom');
      expect(element.querySelector('[data-testid="page-error"]')).not.toBeNull();
      await router.navigateByUrl('/ok');
      await settle(fixture);
      expect(element.querySelector('[data-testid="page-error"]')).toBeNull();
      expect(element.querySelector('[data-testid="text-ok"]')).not.toBeNull();
      expect(element.querySelector('.portal-sidebar')).not.toBeNull();
    });
  });

  it('signed out: shows the screen centred, without the shell', async () => {
    failuresLeft = 1;
    setup([{ path: 'login', component: BoomPage }]);
    const fixture = TestBed.createComponent(App);
    fixture.autoDetectChanges();
    await TestBed.inject(Router).navigateByUrl('/login');
    await settle(fixture);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.login-form-area [data-testid="page-error"]')).not.toBeNull();
    expect(element.querySelector('.portal-sidebar')).toBeNull();

    element.querySelector<HTMLButtonElement>('[data-testid="button-error-retry"]')!.click();
    await settle(fixture);
    expect(element.querySelector('[data-testid="page-error"]')).toBeNull();
    expect(element.querySelector('[data-testid="text-boom"]')?.textContent).toBe('Boom page recovered');
  });

  describe('AppErrorHandler', () => {
    beforeEach(() => setup([]));

    it.each([
      ['an ApiError', { status: 500, code: 'unexpected_response', message: 'x' } satisfies ApiError],
      ['a 401 ApiError', { status: 401, code: 'unauthorized', message: 'Your session has ended.' } satisfies ApiError],
      ['an HttpErrorResponse', new HttpErrorResponse({ status: 404 })],
    ])('only logs %s (no error screen)', async (_label, error) => {
      TestBed.inject(ErrorHandler).handleError(error);
      await new Promise((resolve) => setTimeout(resolve));
      expect(logged).toHaveBeenCalledWith(error);
      expect(TestBed.inject(ErrorScreenService).current()).toBeNull();
    });

    it('logs an unexpected exception and opens the screen; later errors do not replace it', async () => {
      const first = new TypeError('cannot read x');
      TestBed.inject(ErrorHandler).handleError(first);
      TestBed.inject(ErrorHandler).handleError(new Error('second'));
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.inject(ErrorHandler).handleError(new Error('third'));
      await new Promise((resolve) => setTimeout(resolve));
      expect(logged).toHaveBeenCalledWith(first);
      expect(TestBed.inject(ErrorScreenService).current()).toEqual({ error: first });
    });
  });

  it('F9 (#23): never shows the raw JavaScript message, only the friendly sentence', () => {
    setup([]);
    const fixture = TestBed.createComponent(ErrorScreen);
    fixture.componentRef.setInput('error', new TypeError("Cannot read properties of null (reading 'toFixed')"));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[data-testid="text-error-details"]')).toBeNull();
    expect(element.textContent).not.toContain('toFixed');
    expect(element.textContent).toContain('This page hit an error.');
  });
});
