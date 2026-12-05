import { HttpRequest } from '@angular/common/http';

export type MockMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface MockResult {
  status: number;
  body: unknown;
}

export interface MockHandler {
  method: MockMethod;
  urlPattern: RegExp;
  handle(request: HttpRequest<unknown>, params: string[]): MockResult;
}

export function ok(body: unknown = null, status = 200): MockResult {
  return { status, body };
}

export function fail(status: number, code: string, message: string, fieldErrors?: Record<string, string>): MockResult {
  return { status, body: fieldErrors ? { code, message, fieldErrors } : { code, message } };
}

export const MOCK_PERMISSION_DISABLED_MESSAGE = 'This action is turned off by the university administration.';

export function permissionDisabled(): MockResult {
  return fail(403, 'permission_disabled', MOCK_PERMISSION_DISABLED_MESSAGE);
}
