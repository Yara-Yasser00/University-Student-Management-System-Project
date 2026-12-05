import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService, SESSION_STORAGE_KEY, StoredSession } from './core/auth/auth.service';
import { CurrentUser } from './models';

const student: CurrentUser = { loginID: 'ST-2021-0842', role: 'Student', personID: 1, nameEn: 'Mariam Khaled Hassan', email: 'm@hurghada.edu', collegeCode: 'FCAI' };

describe('app routes', () => {
  let http: HttpTestingController;

  function setup(): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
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

  async function open(url: string) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    for (const request of http.match('/api/notifications')) request.flush([]);
    for (const request of http.match('/api/student/dashboard')) request.flush(null, { status: 500, statusText: 'Error' });
    harness.detectChanges();
    return { harness, router: TestBed.inject(Router) };
  }

  beforeAll(async () => {
    await Promise.all([import('./features/auth/login.page'), import('./layout/portal.routes'), import('./features/student/dashboard/student-dashboard.page')]);
  }, 60_000);

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it.each(['/student/dashboard', '/nothing-here', '/instructor/dashboard'])('signed out: %s goes to /login', async (url) => {
    setup();
    const { router } = await open(url);
    expect(router.url).toBe('/login');
  });

  it('signed in: the student dashboard opens inside the shell', async () => {
    setup();
    await signInStudent();
    const { router, harness } = await open('/student/dashboard');
    expect(router.url).toBe('/student/dashboard');
    const root = harness.fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.portal-shell')).not.toBeNull();
    expect(root.querySelector('[data-testid="page-not-found"]')).toBeNull();
  });

  it.each(['/instructor/dashboard', '/admin/system/permissions', '/nothing-here', '/student/nothing-here', '/student'])(
    'signed in student: %s shows the Not found page inside the shell, with no redirect',
    async (url) => {
      setup();
      await signInStudent();
      const { router, harness } = await open(url);
      expect(router.url).toBe(url);
      const root = harness.fixture.nativeElement as HTMLElement;
      expect(root.querySelector('.portal-shell .portal-sidebar')).not.toBeNull();
      const page = root.querySelector('.portal-shell .portal-content [data-testid="page-not-found"]');
      expect(page?.classList.contains('missing-page')).toBe(true);
      expect(page?.querySelector('.eyebrow')?.textContent).toBe('Page not available in this role');
      expect(page?.querySelector('h1.serif-heading')?.textContent).toBe('This view belongs elsewhere.');
      expect(page?.querySelector('p:last-child')?.textContent).toBe('Use the workspace navigation to continue.');
    },
  );

  it('signed in: /login still shows the Login page', async () => {
    setup();
    await signInStudent();
    const { router, harness } = await open('/login');
    expect(router.url).toBe('/login');
    expect(harness.routeNativeElement?.querySelector('.hu-login')).not.toBeNull();
  });

  it('signed out: / and /login open the Login page', async () => {
    setup();
    const harness = await RouterTestingHarness.create();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    expect(router.url).toBe('/login');
    await harness.navigateByUrl('/login');
    expect(router.url).toBe('/login');
    expect(harness.routeNativeElement?.querySelector('.hu-login')).not.toBeNull();
  }, 20_000);
});
