import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  LucideAlertTriangle,
  LucideArrowRight,
  LucideBookOpen,
  LucideCheck,
  LucideDynamicIcon,
  LucideGraduationCap,
  LucideIcon,
  LucideLandmark,
} from '@lucide/angular';
import { isApiError, NETWORK_ERROR_CODE, UNEXPECTED_RESPONSE_CODE } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { roleHome } from '../../core/auth/role-home';
import { LoginPortal } from '../../models';
import { checkLogin } from './login-id';

interface LoginKind {
  key: LoginPortal;
  label: string;
  hint: string;
  icon: LucideIcon;
}

export const LOGIN_KINDS: readonly LoginKind[] = [
  { key: 'student', label: 'Student', hint: 'Student portal', icon: LucideGraduationCap },
  { key: 'instructor', label: 'Instructor', hint: 'Faculty workspace', icon: LucideBookOpen },
  { key: 'admin', label: 'Admin', hint: 'University or college', icon: LucideLandmark },
];

export const LOGIN_CONNECTION_MESSAGE = 'Cannot reach the server. Try again in a moment.';

const COLLEGE_LOGOS: readonly (readonly [string, string])[] = [
  ['fcai', 'Computers & AI'],
  ['edu', 'Education'],
  ['als', 'Al-Alsun'],
  ['sci', 'Science'],
  ['th', 'Tourism & Hotels'],
];

export function loginErrorMessage(error: unknown): string {
  if (!isApiError(error) || error.code === NETWORK_ERROR_CODE || error.code === UNEXPECTED_RESPONSE_CODE || !error.message) {
    return LOGIN_CONNECTION_MESSAGE;
  }
  return error.message;
}

@Component({
  selector: 'app-login-page',
  imports: [LucideDynamicIcon, LucideCheck, LucideAlertTriangle, LucideArrowRight],
  templateUrl: './login.page.html',
  styles: ':host { display: contents; }',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly kinds = LOGIN_KINDS;
  protected readonly collegeLogos = COLLEGE_LOGOS;

  protected readonly kind = signal<LoginPortal>('student');
  protected readonly userId = signal('');
  protected readonly password = signal('');
  protected readonly passwordVisible = signal(false);
  protected readonly error = signal(this.auth.takeSignInNotice());
  protected readonly pending = signal(false);

  protected readonly selected = computed(() => LOGIN_KINDS.find((item) => item.key === this.kind())!);

  protected choose(next: LoginPortal): void {
    this.kind.set(next);
    this.error.set('');
  }

  protected onUserIdInput(value: string): void {
    this.userId.set(value);
    this.error.set('');
  }

  protected onPasswordInput(value: string): void {
    this.password.set(value);
    this.error.set('');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.pending()) return;
    const check = checkLogin(this.kind(), this.userId(), this.password());
    if ('error' in check) {
      this.error.set(check.error);
      return;
    }
    this.pending.set(true);
    this.auth.login({ loginID: this.userId().trim().toUpperCase(), password: this.password(), portal: this.kind() }).subscribe({
      next: (user) => {
        this.pending.set(false);
        void this.router.navigateByUrl(roleHome(user.role));
      },
      error: (error: unknown) => {
        this.pending.set(false);
        this.error.set(loginErrorMessage(error));
      },
    });
  }
}
