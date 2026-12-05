import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from '../api/auth.interceptor';
import { AppErrorHandler } from '../errors/app-error-handler';
import { ErrorScreenService } from '../errors/error-screen.service';
import { LoginPage } from '../../features/auth/login.page';
import { CurrentUser } from '../../models';
import { AuthService, SESSION_STORAGE_KEY, StoredSession } from './auth.service';

const user: CurrentUser = { loginID: 'ADM-FCAI-012', role: 'CollegeAdmin', personID: 3, nameEn: 'Sara Adel', email: 's@hurghada.edu', collegeCode: 'FCAI' };
const MESSAGE = 'This account is inactive. Please contact the college administration.';
const INACTIVE = { code: 'account_inactive', message: MESSAGE };

describe('F9 (A8): account_inactive ends the session once and shows the API sentence on Login', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    localStorage.clear();
    const session: StoredSession = { token: 'token-1', expiresAt: new Date(Date.now() + 3_600_000).toISOString(), user };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ErrorHandler, useClass: AppErrorHandler },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const restoring = auth.restoreSession();
    controller.expectOne('/api/me/permissions').flush([]);
    await restoring;
  });

  afterEach(() => {
    controller.verify();
    localStorage.clear();
  });

  it('two requests failing at the same time: one redirect to /login, session cleared, no error screen', async () => {
    const errors = vi.fn();
    http.get('/api/college/dashboard').subscribe({ error: errors });
    http.get('/api/notifications').subscribe({ error: errors });
    for (const path of ['/api/college/dashboard', '/api/notifications']) controller.expectOne(path).flush(INACTIVE, { status: 403, statusText: 'Forbidden' });
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/login');
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(errors).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve));
    expect(TestBed.inject(ErrorScreenService).current()).toBeNull();
  });

  it('the Login page shows the API sentence once, in the sign-in message place', () => {
    http.get('/api/college/dashboard').subscribe();
    controller.expectOne('/api/college/dashboard').flush(INACTIVE, { status: 403, statusText: 'Forbidden' });
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const alert = (fixture.nativeElement as HTMLElement).querySelector('.hu-login-error[role="alert"]');
    expect(alert?.textContent?.trim()).toBe(MESSAGE);
    const again = TestBed.createComponent(LoginPage);
    again.detectChanges();
    expect((again.nativeElement as HTMLElement).querySelector('[role="alert"]')).toBeNull();
  });

  it('403 permission_disabled does not end the session (unchanged)', () => {
    const error = vi.fn();
    http.get('/api/student/attendance').subscribe({ error });
    controller.expectOne('/api/student/attendance').flush({ code: 'permission_disabled', message: 'Off.' }, { status: 403, statusText: 'Forbidden' });
    expect(error).toHaveBeenCalledTimes(1);
    expect(auth.isAuthenticated()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('F9 (A8): start-up with an inactive account', () => {
  it('a 403 account_inactive on the permissions request does not hang start-up: the session ends', async () => {
    localStorage.clear();
    const session: StoredSession = { token: 'token-1', expiresAt: new Date(Date.now() + 3_600_000).toISOString(), user };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])] });
    const controller = TestBed.inject(HttpTestingController);
    const auth = TestBed.inject(AuthService);
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const restoring = auth.restoreSession();
    controller.expectOne('/api/me/permissions').flush(INACTIVE, { status: 403, statusText: 'Forbidden' });
    await restoring;
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.takeSignInNotice()).toBe(MESSAGE);
    controller.verify();
    localStorage.clear();
  });
});
