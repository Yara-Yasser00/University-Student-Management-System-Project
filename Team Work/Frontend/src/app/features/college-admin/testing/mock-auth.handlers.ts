import { HttpRequest } from '@angular/common/http';
import {
  COLLEGE_ADMIN_PERMISSION_KEYS,
  CurrentUser,
  INSTRUCTOR_PERMISSION_KEYS,
  LoginResponse,
  PermissionKey,
  PermissionState,
  STUDENT_PERMISSION_KEYS,
  UserRole,
} from '../../../models';
import { MOCK_COLLEGE_CODES, MOCK_GENERIC_NAMES, MOCK_USERS, mockPermission } from './mock-data';
import { MockHandler, MockResult, fail, ok } from './mock-http';

const SESSION_HOURS = 8;
const TOKEN_PREFIX = 'mock-token.';

export const MOCK_LOGIN_MESSAGES = {
  passwordRequired: 'Enter your password.',
  idRequired: 'Enter your University ID.',
  wrongPortal: 'This ID does not belong to the selected portal.',
  invalidCredentials: 'The login ID or password is incorrect.',
  accountInactive: 'This account is not active. Contact your administrator.',
} as const;

export const MOCK_WRONG_PASSWORD = 'wrong';

export const MOCK_INACTIVE_IDS: readonly string[] = ['ST-2019-0000', 'ADM-SCI-099'];

const COLLEGE_ADMIN_ID = new RegExp(`^ADM-(${MOCK_COLLEGE_CODES.join('|')})-`);

function roleFromId(portal: string, id: string): { role: UserRole; collegeCode: string | null } | { error: string } {
  if (portal === 'student') return id.startsWith('ST-') ? { role: 'Student', collegeCode: 'FCAI' } : { error: MOCK_LOGIN_MESSAGES.wrongPortal };
  if (portal === 'instructor') return id.startsWith('INS-') ? { role: 'Instructor', collegeCode: 'FCAI' } : { error: MOCK_LOGIN_MESSAGES.wrongPortal };
  if (portal !== 'admin') return { error: MOCK_LOGIN_MESSAGES.wrongPortal };
  if (id.startsWith('ADM-UNI-')) return { role: 'UniversityAdmin', collegeCode: null };
  const owned = accountSources.map((source) => source.userFor(id, 'CollegeAdmin')).find(Boolean);
  if (owned) return { role: 'CollegeAdmin', collegeCode: owned.collegeCode };
  const college = COLLEGE_ADMIN_ID.exec(id);
  return college ? { role: 'CollegeAdmin', collegeCode: college[1] } : { error: MOCK_LOGIN_MESSAGES.wrongPortal };
}

function portalOfId(id: string): string {
  if (id.startsWith('ST-')) return 'student';
  if (id.startsWith('INS-')) return 'instructor';
  return 'admin';
}

export interface MockAccountSource {
  userFor(loginID: string, role: UserRole): CurrentUser | null;
  isInactive(loginID: string, role: UserRole, collegeCode: string | null): boolean;
}
const accountSources: MockAccountSource[] = [];

const deactivatedIds = new Set<string>();
export function setMockAccountInactive(loginID: string, inactive = true): void {
  if (inactive) deactivatedIds.add(loginID.toUpperCase());
  else deactivatedIds.delete(loginID.toUpperCase());
}
export function resetMockInactiveAccounts(): void {
  deactivatedIds.clear();
}

export function mockAccountInactive(request: HttpRequest<unknown>): MockResult | null {
  const user = mockUserFromRequest(request);
  if (!user) return null;
  const inactive = deactivatedIds.has(user.loginID) || MOCK_INACTIVE_IDS.includes(user.loginID) || accountSources.some((source) => source.isInactive(user.loginID, user.role, user.collegeCode));
  return inactive ? fail(403, 'account_inactive', MOCK_LOGIN_MESSAGES.accountInactive) : null;
}
export function registerMockAccountSource(source: MockAccountSource): void {
  if (!accountSources.includes(source)) accountSources.push(source);
}

function userFor(id: string, role: UserRole, collegeCode: string | null): CurrentUser {
  for (const source of accountSources) {
    const user = source.userFor(id, role);
    if (user) return user;
  }
  const known = MOCK_USERS.find((user) => user.loginID === id && user.role === role);
  return known ? { ...known } : { loginID: id, role, personID: 0, nameEn: MOCK_GENERIC_NAMES[role], email: '', collegeCode };
}

function createToken(loginID: string, expiresAt: string): string {
  return TOKEN_PREFIX + btoa(JSON.stringify({ loginID, expiresAt }));
}

export function mockUserFromRequest(request: HttpRequest<unknown>): CurrentUser | null {
  const header = request.headers.get('Authorization') ?? '';
  if (!header.startsWith(`Bearer ${TOKEN_PREFIX}`)) return null;
  try {
    const payload = JSON.parse(atob(header.slice(`Bearer ${TOKEN_PREFIX}`.length))) as { loginID?: unknown; expiresAt?: unknown };
    if (typeof payload.loginID !== 'string' || typeof payload.expiresAt !== 'string') return null;
    if (!(Date.parse(payload.expiresAt) > Date.now())) return null;
    const result = roleFromId(portalOfId(payload.loginID), payload.loginID);
    return 'error' in result ? null : userFor(payload.loginID, result.role, result.collegeCode);
  } catch {
    return null;
  }
}

export function unauthorized(): MockResult {
  return fail(401, 'unauthorized', 'Your session has ended. Please sign in again.');
}

const PERMISSION_KEYS_BY_ROLE: Record<UserRole, readonly PermissionKey[]> = {
  Student: STUDENT_PERMISSION_KEYS,
  Instructor: INSTRUCTOR_PERMISSION_KEYS,
  CollegeAdmin: COLLEGE_ADMIN_PERMISSION_KEYS,
  UniversityAdmin: [],
};

export const mockAuthHandlers: MockHandler[] = [
  {
    method: 'POST',
    urlPattern: /^\/auth\/login$/,
    handle: (request) => {
      const body = (request.body ?? {}) as { loginID?: unknown; password?: unknown; portal?: unknown };
      const password = typeof body.password === 'string' ? body.password : '';
      const id = typeof body.loginID === 'string' ? body.loginID.trim().toUpperCase() : '';
      const portal = typeof body.portal === 'string' ? body.portal : '';
      const result = id ? roleFromId(portal, id) : null;
      if (result && 'error' in result) return fail(400, 'invalid_login_id', result.error);
      if (!result) return fail(400, 'login_id_required', MOCK_LOGIN_MESSAGES.idRequired, { loginID: MOCK_LOGIN_MESSAGES.idRequired });
      if (!password.trim()) return fail(400, 'password_required', MOCK_LOGIN_MESSAGES.passwordRequired, { password: MOCK_LOGIN_MESSAGES.passwordRequired });
      if (password.trim().toLowerCase() === MOCK_WRONG_PASSWORD) return fail(401, 'invalid_credentials', MOCK_LOGIN_MESSAGES.invalidCredentials);
      const user = userFor(id, result.role, result.collegeCode);
      if (deactivatedIds.has(id) || MOCK_INACTIVE_IDS.includes(id) || accountSources.some((source) => source.isInactive(id, result.role, user.collegeCode))) return fail(403, 'account_inactive', MOCK_LOGIN_MESSAGES.accountInactive);
      const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000).toISOString();
      const response: LoginResponse = { token: createToken(id, expiresAt), expiresAt, user };
      return ok(response);
    },
  },
  {
    method: 'GET',
    urlPattern: /^\/auth\/me$/,
    handle: (request) => {
      const user = mockUserFromRequest(request);
      return user ? ok(user) : unauthorized();
    },
  },
  {
    method: 'GET',
    urlPattern: /^\/me\/permissions$/,
    handle: (request) => {
      const user = mockUserFromRequest(request);
      if (!user) return unauthorized();
      const list: PermissionState[] = PERMISSION_KEYS_BY_ROLE[user.role].map((permissionKey) => ({
        permissionKey,
        isEnabled: mockPermission(user.loginID, permissionKey),
      }));
      return ok(list);
    },
  },
];
