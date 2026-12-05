import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService, SESSION_STORAGE_KEY } from '../auth/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let endSession: ReturnType<typeof vi.fn>;
  let endInactiveSession: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    endSession = vi.fn();
    endInactiveSession = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { token: signal('token-1'), endSession, endInactiveSession } },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('adds the Bearer token to API requests', () => {
    http.get('/api/terms/current').subscribe();
    const request = controller.expectOne('/api/terms/current');
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-1');
    request.flush({});
  });

  it('does not add the token to the login request or to non-API requests', () => {
    http.post('/api/auth/login', {}).subscribe();
    http.get('/img/logo-hu.png').subscribe();
    expect(controller.expectOne('/api/auth/login').request.headers.has('Authorization')).toBe(false);
    expect(controller.expectOne('/img/logo-hu.png').request.headers.has('Authorization')).toBe(false);
  });

  it('ends the session (clear and go to /login) on a 401', () => {
    http.get('/api/auth/me').subscribe({ error: () => undefined });
    controller.expectOne('/api/auth/me').flush({ code: 'unauthorized', message: 'Ended' }, { status: 401, statusText: 'Unauthorized' });
    expect(endSession).toHaveBeenCalledTimes(1);
  });

  it('does not end the session on a 401 from the login request', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    controller.expectOne('/api/auth/login').flush({ code: 'invalid_credentials', message: 'Wrong' }, { status: 401, statusText: 'Unauthorized' });
    expect(endSession).not.toHaveBeenCalled();
  });

  describe('F9 (A8): 403 account_inactive', () => {
    const INACTIVE = { code: 'account_inactive', message: 'This account is inactive. Please contact the college administration.' };

    it('on a normal call: ends the session with the API sentence; the page gets no answer (no error state)', () => {
      const next = vi.fn();
      const error = vi.fn();
      const complete = vi.fn();
      http.get('/api/student/dashboard').subscribe({ next, error, complete });
      controller.expectOne('/api/student/dashboard').flush(INACTIVE, { status: 403, statusText: 'Forbidden' });
      expect(endInactiveSession).toHaveBeenCalledExactlyOnceWith(INACTIVE.message);
      expect(endSession).not.toHaveBeenCalled();
      expect([next, error, complete].map((spy) => spy.mock.calls.length)).toEqual([0, 0, 0]);
    });

    it('on the login request: unchanged, the page gets the 403 and shows the sentence itself', () => {
      const error = vi.fn();
      http.post('/api/auth/login', {}).subscribe({ error });
      controller.expectOne('/api/auth/login').flush(INACTIVE, { status: 403, statusText: 'Forbidden' });
      expect(endInactiveSession).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledTimes(1);
    });

    it.each(['permission_disabled', 'forbidden'])('403 %s is unchanged: the page gets the error, the session stays', (code) => {
      const error = vi.fn();
      http.get('/api/student/attendance').subscribe({ error });
      controller.expectOne('/api/student/attendance').flush({ code, message: 'Off.' }, { status: 403, statusText: 'Forbidden' });
      expect(endInactiveSession).not.toHaveBeenCalled();
      expect(endSession).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledTimes(1);
    });
  });

  it('does not end the session on other errors', () => {
    http.get('/api/auth/me').subscribe({ error: () => undefined });
    controller.expectOne('/api/auth/me').flush({ code: 'forbidden', message: 'No' }, { status: 403, statusText: 'Forbidden' });
    expect(endSession).not.toHaveBeenCalled();
  });
});

describe('authInterceptor with the real session', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'token-1',
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        user: { loginID: 'ST-2021-0842', role: 'Student', personID: 1, nameEn: 'Mariam Khaled Hassan', email: 'm@hurghada.edu', collegeCode: 'FCAI' },
      }),
    );
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])],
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

  it('keeps the session and does not navigate on a 401 invalid_credentials from the login request', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    controller.expectOne('/api/auth/login').flush({ code: 'invalid_credentials', message: 'The login ID or password is incorrect.' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(true);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('clears the session and returns to /login on a 401 from another request', () => {
    http.get('/api/student/dashboard').subscribe({ error: () => undefined });
    controller.expectOne('/api/student/dashboard').flush({ code: 'unauthorized', message: 'Ended' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
