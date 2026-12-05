import { HttpErrorResponse, HttpHeaders, HttpParams, HttpRequest } from '@angular/common/http';
import { Provider, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, NEVER, Observable, of, throwError } from 'rxjs';
import { ApiClient, QueryParams } from '../../core/api/api-client';
import { toApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { resetMockCollegeAdmin } from './testing/mock-college-admin-data';
import { resetMockCollegeAdminSession } from './testing/mock-college-admin.handlers';
import { resolveMockRequest } from './testing/mock-registry';
import { ApiError, LoginResponse } from '../../models';

export interface ApiCall {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

export class FakeCollegeApi {
  readonly calls: ApiCall[] = [];
  readonly failures: { pattern: RegExp; error: ApiError }[] = [];
  readonly pending: RegExp[] = [];
  readonly changes: { pattern: RegExp; change: (body: Record<string, unknown>) => unknown }[] = [];
  private readonly token: string;

  constructor(loginID: string) {
    const result = resolveMockRequest(new HttpRequest('POST', '/api/auth/login', { loginID, password: 'x', portal: 'admin' }));
    this.token = (result.body as LoginResponse).token;
  }

  fail(pattern: RegExp, error: Partial<ApiError> = {}): void {
    this.failures.push({ pattern, error: { status: 500, code: 'server_error', message: 'Server error', ...error } });
  }

  clear(): void {
    this.failures.length = 0;
    this.pending.length = 0;
    this.changes.length = 0;
  }

  callsTo(method: string, path: string): ApiCall[] {
    return this.calls.filter((call) => call.method === method && call.path === path);
  }

  readonly client: Pick<ApiClient, 'get' | 'post' | 'put' | 'delete'> = {
    get: <T>(path: string, query?: QueryParams) => this.send<T>('GET', path, null, query),
    post: <T>(path: string, body: unknown = null) => this.send<T>('POST', path, body),
    put: <T>(path: string, body: unknown = null) => this.send<T>('PUT', path, body),
    delete: <T>(path: string) => this.send<T>('DELETE', path, null),
  };

  private send<T>(method: string, path: string, body: unknown, query?: QueryParams): Observable<T> {
    const values: Record<string, string> = {};
    for (const [key, value] of Object.entries(query ?? {})) if (value !== null && value !== undefined && value !== '') values[key] = String(value);
    this.calls.push({ method, path, query: values, body });
    if (this.pending.some((pattern) => pattern.test(path))) return NEVER;
    const failure = this.failures.find((item) => item.pattern.test(path));
    if (failure) return throwError(() => failure.error);
    const headers = new HttpHeaders({ Authorization: `Bearer ${this.token}` });
    const params = new HttpParams({ fromObject: values });
    const url = `/api${path}`;
    const request = method === 'GET' || method === 'DELETE' ? new HttpRequest(method, url, { headers, params }) : new HttpRequest(method as 'POST' | 'PUT', url, body, { headers, params });
    const result = resolveMockRequest(request);
    if (result.status >= 400) return throwError(() => toApiError(new HttpErrorResponse({ status: result.status, error: result.body })));
    const change = this.changes.find((item) => item.pattern.test(path));
    return of((change ? change.change(result.body as Record<string, unknown>) : result.body) as T);
  }
}

export function collegeApi(loginID = 'ADM-FCAI-012'): { api: FakeCollegeApi; providers: Provider[] } {
  resetMockCollegeAdmin();
  resetMockCollegeAdminSession();
  const api = new FakeCollegeApi(loginID);
  return {
    api,
    providers: [
      { provide: ApiClient, useValue: api.client },
      { provide: AuthService, useValue: { currentUser: () => ({ loginID, role: 'CollegeAdmin', collegeCode: 'FCAI', nameEn: 'Sara Adel' }) } },
    ],
  };
}

export const FORBIDDEN: Partial<ApiError> = { status: 403, code: 'forbidden', message: 'College Admins only.' };

export interface RenderOptions {
  loginID?: string;
  routeId?: string;
  params?: Record<string, string>;
  prepare?: (api: FakeCollegeApi) => void;
}

export function renderCollegePage<T>(component: Type<T>, options: RenderOptions = {}) {
  const setup = collegeApi(options.loginID);
  const paramMap = new BehaviorSubject(convertToParamMap({ id: options.routeId ?? '', ...options.params }));
  options.prepare?.(setup.api);
  TestBed.configureTestingModule({
    providers: [
      ...setup.providers,
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: paramMap.value }, paramMap } },
    ],
  });
  const navigated: string[] = [];
  TestBed.inject(Router).navigateByUrl = ((url: string) => {
    navigated.push(url);
    return Promise.resolve(true);
  }) as Router['navigateByUrl'];
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  const all = <E extends Element = HTMLElement>(selector: string) => [...element.querySelectorAll<E>(selector)];
  const id = <E extends Element = HTMLElement>(testId: string) => element.querySelector<E>(`[data-testid="${testId}"]`);
  const text = (testId: string) => id(testId)?.textContent?.trim() ?? null;
  const click = (testId: string) => {
    const target = id(testId);
    if (!target) throw new Error(`No element ${testId}`);
    target.click();
    fixture.detectChanges();
  };
  const type = (testId: string, value: string) => {
    const input = id<HTMLInputElement>(testId)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const select = (testId: string, value: string) => {
    const field = id<HTMLSelectElement>(testId)!;
    field.value = value;
    field.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const options_ = (testId: string) => [...id<HTMLSelectElement>(testId)!.options].map((option) => [option.value, option.textContent?.trim()]);
  const strip = () => all('.student-info-strip .detail-item').map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
  const setParams = (params: Record<string, string>) => {
    paramMap.next(convertToParamMap(params));
    fixture.detectChanges();
  };
  return { fixture, element, api: setup.api, navigated, all, id, text, click, type, select, options: options_, strip, setParams };
}
