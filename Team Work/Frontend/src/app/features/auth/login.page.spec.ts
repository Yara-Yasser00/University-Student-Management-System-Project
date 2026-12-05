import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ErrorHandler } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from '../../core/api/auth.interceptor';
import { AuthService } from '../../core/auth/auth.service';
import { AppErrorHandler } from '../../core/errors/app-error-handler';
import { ErrorScreenService } from '../../core/errors/error-screen.service';
import { LoginErrorCode, LoginResponse } from '../../models';
import { LOGIN_MESSAGES } from './login-id';
import { LOGIN_CONNECTION_MESSAGE, LoginPage } from './login.page';

const response: LoginResponse = {
  token: 'token-1',
  expiresAt: new Date(Date.now() + 8 * 3_600_000).toISOString(),
  user: { loginID: 'ADM-FCAI-012', role: 'CollegeAdmin', personID: 3, nameEn: 'Sara Adel', email: 's@hurghada.edu', collegeCode: 'FCAI' },
};

describe('LoginPage', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<LoginPage>;
  let element: HTMLElement;
  let navigate: ReturnType<typeof vi.spyOn>;

  function render(): void {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ErrorHandler, useClass: AppErrorHandler },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  }

  const q = <T extends HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`)!;
  const idInput = () => q<HTMLInputElement>('input-university-id');
  const passwordInput = () => q<HTMLInputElement>('input-password');
  const submitButton = () => q<HTMLButtonElement>('button-demo-sign-in');
  const errorText = () => element.querySelector('[role="alert"]')?.textContent?.trim() ?? null;

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
  function choose(kind: 'student' | 'instructor' | 'admin'): void {
    q<HTMLButtonElement>(`button-role-${kind}`).click();
    fixture.detectChanges();
  }
  function submit(): void {
    element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  const PASSWORD = 'secret';

  describe('with an ID and a password typed', () => {
    beforeEach(() => {
      render();
      type(idInput(), 'ST-2021-0842');
      type(passwordInput(), PASSWORD);
    });

    it('starts with the Student card selected', () => {
      expect(q('button-role-student').getAttribute('aria-checked')).toBe('true');
      expect(q('button-role-student').querySelector('.role-check')).not.toBeNull();
      expect(submitButton().textContent?.trim()).toBe('Sign in as Student');
    });

    it('changes the portal and the button text when another card is chosen', () => {
      choose('instructor');
      expect(submitButton().textContent?.trim()).toBe('Sign in as Instructor');
      expect(q('button-role-instructor').getAttribute('aria-checked')).toBe('true');
      expect(q('button-role-student').getAttribute('aria-checked')).toBe('false');

      choose('admin');
      type(idInput(), 'ADM-UNI-001');
      expect(submitButton().textContent?.trim()).toBe('Sign in as Admin');
      submit();
      const request = http.expectOne('/api/auth/login');
      expect(request.request.body).toEqual({ loginID: 'ADM-UNI-001', password: PASSWORD, portal: 'admin' });
      request.flush({ code: 'invalid_login_id', message: 'x' }, { status: 400, statusText: 'Bad Request' });
    });

    it('shows and hides the password', () => {
      const toggle = q<HTMLButtonElement>('button-toggle-password');
      expect(passwordInput().type).toBe('password');
      expect(toggle.textContent).toBe('Show');
      toggle.click();
      fixture.detectChanges();
      expect(passwordInput().type).toBe('text');
      expect(toggle.textContent).toBe('Hide');
      toggle.click();
      fixture.detectChanges();
      expect(passwordInput().type).toBe('password');
    });

    it.each([
      ['student', '', '', LOGIN_MESSAGES.passwordRequired],
      ['student', '', 'secret', LOGIN_MESSAGES.idRequired],
      ['student', 'INS-0048', 'secret', LOGIN_MESSAGES.student],
      ['instructor', 'ST-2021-0842', 'secret', LOGIN_MESSAGES.instructor],
      ['admin', 'ADM-001', 'secret', LOGIN_MESSAGES.admin],
    ] as const)('on the %s card, ID "%s" and password "%s" shows the client error', (kind, id, password, message) => {
      choose(kind);
      type(idInput(), id);
      type(passwordInput(), password);
      submit();
      expect(errorText()).toBe(message);
      http.expectNone('/api/auth/login');
    });

    it('shows the API error message', () => {
      submit();
      http.expectOne('/api/auth/login').flush({ code: 'unauthorized', message: 'The University ID or password is not correct.' }, { status: 401, statusText: 'Unauthorized' });
      fixture.detectChanges();
      expect(errorText()).toBe('The University ID or password is not correct.');
      expect(navigate).not.toHaveBeenCalled();
    });

    it.each([
      [LoginErrorCode.InvalidLoginId, 400, 'This ID does not belong to the selected portal.'],
      [LoginErrorCode.InvalidCredentials, 401, 'The login ID or password is incorrect.'],
      [LoginErrorCode.AccountInactive, 403, 'This account is not active. Contact your administrator.'],
    ] as const)('shows %s (%i) inline, keeps the password, enables the button and clears it on typing', (code, status, message) => {
      const auth = TestBed.inject(AuthService);
      const errorScreen = TestBed.inject(ErrorScreenService);
      type(passwordInput(), 'wrong');
      submit();
      http.expectOne('/api/auth/login').flush({ code, message }, { status, statusText: 'Error' });
      fixture.detectChanges();

      expect(errorText()).toBe(message);
      expect(element.querySelector('.notice.notice-warn.hu-login-error')).not.toBeNull();
      expect(submitButton().disabled).toBe(false);
      expect(passwordInput().value).toBe('wrong');
      expect(auth.isAuthenticated()).toBe(false);
      expect(navigate).not.toHaveBeenCalled();
      expect(errorScreen.current()).toBeNull();

      type(passwordInput(), 'wrong2');
      expect(errorText()).toBeNull();
    });

    it('does not open the error screen for a 403 account_inactive', async () => {
      submit();
      http.expectOne('/api/auth/login').flush({ code: 'account_inactive', message: 'Inactive.' }, { status: 403, statusText: 'Forbidden' });
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
      expect(TestBed.inject(ErrorScreenService).current()).toBeNull();
      expect(errorText()).toBe('Inactive.');
    });

    it('shows the fixed sentence when the server cannot be reached', () => {
      submit();
      http.expectOne('/api/auth/login').error(new ProgressEvent('error'), { status: 0 });
      fixture.detectChanges();
      expect(errorText()).toBe(LOGIN_CONNECTION_MESSAGE);
      expect(LOGIN_CONNECTION_MESSAGE).toBe('Cannot reach the server. Try again in a moment.');
    });

    it('shows the fixed sentence for an unexpected answer', () => {
      submit();
      http.expectOne('/api/auth/login').flush('<html>', { status: 502, statusText: 'Bad Gateway' });
      fixture.detectChanges();
      expect(errorText()).toBe(LOGIN_CONNECTION_MESSAGE);
    });

    it('disables the submit button while the request runs and sends only once', () => {
      submit();
      expect(submitButton().disabled).toBe(true);
      submit();
      const request = http.expectOne('/api/auth/login');
      request.flush({ code: 'invalid_login_id', message: 'Wrong ID.' }, { status: 400, statusText: 'Bad Request' });
      fixture.detectChanges();
      expect(submitButton().disabled).toBe(false);
    });

    it('clears the error when the ID or the password is typed', () => {
      type(passwordInput(), '');
      submit();
      expect(errorText()).toBe(LOGIN_MESSAGES.passwordRequired);
      type(passwordInput(), 'a');
      expect(errorText()).toBeNull();

      type(idInput(), '');
      submit();
      expect(errorText()).toBe(LOGIN_MESSAGES.idRequired);
      type(idInput(), 'S');
      expect(errorText()).toBeNull();
    });

    it('signs in and goes to the home of the returned role', () => {
      choose('admin');
      type(idInput(), ' adm-fcai-012 ');
      submit();
      const request = http.expectOne('/api/auth/login');
      expect(request.request.body).toEqual({ loginID: 'ADM-FCAI-012', password: PASSWORD, portal: 'admin' });
      request.flush(response);
      http.expectOne('/api/me/permissions').flush([]);
      expect(navigate).toHaveBeenCalledWith('/admin/college/dashboard');
    });
  });

  describe('when the page opens', () => {
    beforeEach(() => render());

    it('starts with empty fields and has no footnote', () => {
      expect(idInput().value).toBe('');
      expect(passwordInput().value).toBe('');
      expect(element.querySelector('.login-footnote')).toBeNull();
    });

    it('keeps what the user typed when another card is chosen, and clears only the error', () => {
      type(idInput(), 'INS-1');
      submit();
      expect(errorText()).toBe(LOGIN_MESSAGES.passwordRequired);
      choose('instructor');
      expect(idInput().value).toBe('INS-1');
      expect(errorText()).toBeNull();
    });
  });
});
