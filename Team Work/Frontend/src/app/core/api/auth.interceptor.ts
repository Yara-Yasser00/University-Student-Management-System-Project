import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { NEVER, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

function isApiRequest(request: HttpRequest<unknown>): boolean {
  return request.url === environment.apiBaseUrl || request.url.startsWith(`${environment.apiBaseUrl}/`);
}

function isLoginRequest(request: HttpRequest<unknown>): boolean {
  return request.method === 'POST' && request.url.split('?')[0] === `${environment.apiBaseUrl}/auth/login`;
}

export const ACCOUNT_INACTIVE_CODE = 'account_inactive';

function bodyField(error: HttpErrorResponse, field: 'code' | 'message'): string {
  const body = error.error as Record<string, unknown> | null;
  return body && typeof body === 'object' && typeof body[field] === 'string' ? (body[field] as string) : '';
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request) || isLoginRequest(request)) return next(request);

  const auth = inject(AuthService);
  const token = auth.token();
  const authorized = token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

  return next(authorized).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) auth.endSession();
      if (error instanceof HttpErrorResponse && error.status === 403 && bodyField(error, 'code') === ACCOUNT_INACTIVE_CODE) {
        auth.endInactiveSession(bodyField(error, 'message'));
        return NEVER;
      }
      return throwError(() => error);
    }),
  );
};
