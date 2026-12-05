import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject, firstValueFrom, map, switchMap, takeUntil, throwError } from 'rxjs';
import { ApiError, CurrentUser, LoginRequest, LoginResponse, UserRole } from '../../models';
import { ApiClient } from '../api/api-client';
import { UNEXPECTED_RESPONSE_CODE } from '../api/api-error';
import { PermissionsService } from './permissions.service';

export const SESSION_STORAGE_KEY = 'usms.session';

export interface StoredSession {
  token: string;
  expiresAt: string;
  user: CurrentUser;
}

const USER_ROLES: readonly string[] = Object.values(UserRole);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toSession(value: unknown): StoredSession | null {
  if (!isRecord(value) || !isRecord(value['user'])) return null;
  const { token, expiresAt } = value;
  const user = value['user'];
  const valid =
    typeof token === 'string' && token.length > 0 &&
    typeof expiresAt === 'string' && !Number.isNaN(Date.parse(expiresAt)) &&
    typeof user['loginID'] === 'string' &&
    typeof user['role'] === 'string' && USER_ROLES.includes(user['role']) &&
    typeof user['personID'] === 'number' &&
    typeof user['nameEn'] === 'string' &&
    typeof user['email'] === 'string' &&
    (typeof user['collegeCode'] === 'string' || user['collegeCode'] === null);
  return valid ? { token, expiresAt, user: user as unknown as CurrentUser } : null;
}

function isExpired(session: StoredSession): boolean {
  return Date.parse(session.expiresAt) <= Date.now();
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionsService);
  private readonly session = signal<StoredSession | null>(null);

  readonly currentUser = computed<CurrentUser | null>(() => this.session()?.user ?? null);
  readonly token = computed<string | null>(() => this.session()?.token ?? null);
  readonly role = computed<UserRole | null>(() => this.session()?.user.role ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);

  private readonly signInNotice = signal('');
  private readonly ended = new Subject<void>();

  login(request: LoginRequest): Observable<CurrentUser> {
    return this.api.post<LoginResponse>('/auth/login', request).pipe(
      switchMap((response) => {
        const session = toSession(response);
        if (!session) {
          const error: ApiError = { status: 200, code: UNEXPECTED_RESPONSE_CODE, message: 'Something went wrong. Please try again.' };
          return throwError(() => error);
        }
        this.setSession(session);
        return this.permissions.load().pipe(map(() => session.user));
      }),
    );
  }

  signOut(): void {
    this.endSession();
  }

  endSession(): void {
    this.clearSession();
    this.ended.next();
    void this.router.navigateByUrl('/login');
  }

  endInactiveSession(message: string): void {
    if (!this.session()) return;
    this.signInNotice.set(message);
    this.endSession();
  }

  takeSignInNotice(): string {
    const message = this.signInNotice();
    this.signInNotice.set('');
    return message;
  }

  async restoreSession(): Promise<void> {
    const stored = toSession(this.readStorage());
    if (!stored || isExpired(stored)) {
      this.clearSession();
      return;
    }
    this.session.set(stored);
    await firstValueFrom(this.permissions.load().pipe(takeUntil(this.ended)), { defaultValue: undefined });
  }

  hasValidSession(): boolean {
    const current = this.session();
    if (!current) return false;
    if (isExpired(current)) {
      this.clearSession();
      return false;
    }
    return true;
  }

  private setSession(session: StoredSession): void {
    this.session.set(session);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
    }
  }

  private clearSession(): void {
    this.session.set(null);
    this.permissions.clear();
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
    }
  }

  private readStorage(): unknown {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  }
}
