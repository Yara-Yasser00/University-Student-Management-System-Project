import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { CurrentUser, LoginResponse, PermissionState } from '../../models';
import { AuthService, SESSION_STORAGE_KEY, StoredSession } from './auth.service';
import { PermissionsService } from './permissions.service';

const user: CurrentUser = {
  loginID: 'ST-TEST-0001',
  role: 'Student',
  personID: 1,
  nameEn: 'Test Student',
  email: 'test.student@hurghada.edu',
  collegeCode: 'FCAI',
};
const inHours = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const permissions: PermissionState[] = [
  { permissionKey: 'student.viewProfile', isEnabled: true },
  { permissionKey: 'student.registerCourses', isEnabled: false },
];

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  function signIn(): void {
    const response: LoginResponse = { token: 'token-1', expiresAt: inHours(8), user };
    auth.login({ loginID: user.loginID, password: 'secret', portal: 'student' }).subscribe();
    http.expectOne({ method: 'POST', url: '/api/auth/login' }).flush(response);
    http.expectOne({ method: 'GET', url: '/api/me/permissions' }).flush(permissions);
  }

  it('stores the session and loads the permissions after a successful login', () => {
    let result: CurrentUser | undefined;
    const response: LoginResponse = { token: 'token-1', expiresAt: inHours(8), user };
    auth.login({ loginID: user.loginID, password: 'secret', portal: 'student' }).subscribe((value) => (result = value));
    const loginRequest = http.expectOne({ method: 'POST', url: '/api/auth/login' });
    expect(loginRequest.request.body).toEqual({ loginID: user.loginID, password: 'secret', portal: 'student' });
    loginRequest.flush(response);
    http.expectOne({ method: 'GET', url: '/api/me/permissions' }).flush(permissions);

    expect(result).toEqual(user);
    expect(auth.currentUser()).toEqual(user);
    expect(auth.token()).toBe('token-1');
    expect(auth.role()).toBe('Student');
    expect(auth.isAuthenticated()).toBe(true);
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')).toEqual(response);
    expect(TestBed.inject(PermissionsService).can('student.viewProfile')).toBe(true);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('restores a valid stored session and loads the permissions', async () => {
    const stored: StoredSession = { token: 'token-2', expiresAt: inHours(2), user };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));
    const restoring = auth.restoreSession();
    http.expectOne({ method: 'GET', url: '/api/me/permissions' }).flush(permissions);
    await restoring;
    expect(auth.currentUser()).toEqual(user);
    expect(TestBed.inject(PermissionsService).loaded()).toBe(true);
  });

  it('clears an expired stored session on restoreSession', async () => {
    const stored: StoredSession = { token: 'token-3', expiresAt: inHours(-1), user };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));
    await auth.restoreSession();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('clears damaged stored data on restoreSession', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{not json');
    await auth.restoreSession();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();

    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 'x', expiresAt: inHours(1), user: { loginID: 'A' } }));
    await auth.restoreSession();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('signOut clears the session and navigates to /login', () => {
    signIn();
    auth.signOut();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(TestBed.inject(PermissionsService).can('student.viewProfile')).toBe(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('does not throw when storage is unavailable and keeps the session in memory', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => signIn()).not.toThrow();
    expect(auth.currentUser()).toEqual(user);
    await expect(auth.restoreSession()).resolves.toBeUndefined();
    expect(() => auth.signOut()).not.toThrow();
  });

  it('treats a session as invalid once expiresAt has passed', () => {
    const response: LoginResponse = { token: 'token-4', expiresAt: inHours(8), user };
    auth.login({ loginID: user.loginID, password: 'secret', portal: 'student' }).subscribe();
    http.expectOne('/api/auth/login').flush(response);
    http.expectOne('/api/me/permissions').flush(permissions);
    expect(auth.hasValidSession()).toBe(true);

    vi.spyOn(Date, 'now').mockReturnValue(Date.parse(response.expiresAt) + 1);
    expect(auth.hasValidSession()).toBe(false);
    expect(auth.isAuthenticated()).toBe(false);
  });
});
