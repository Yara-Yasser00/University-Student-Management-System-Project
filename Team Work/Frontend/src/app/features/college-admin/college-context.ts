import { Signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { LookupsService } from '../../core/lookups/lookups.service';
import { TermService } from '../../core/term/term.service';
import { termLabel } from '../../models';

export function injectCollegeEyebrow(): Signal<string> {
  const auth = inject(AuthService);
  const lookups = inject(LookupsService);
  lookups.loadColleges();
  const term = injectTermLabel();
  return computed(() => [lookups.collegeName(auth.currentUser()?.collegeCode ?? null), term()].filter(Boolean).join(' · '));
}

export function injectTermLabel(): Signal<string> {
  const term = toSignal(inject(TermService).current().pipe(catchError(() => of(null))), { initialValue: null });
  return computed(() => {
    const current = term();
    return current ? termLabel(current) : '';
  });
}

export function injectCollegeName(): Signal<string> {
  const auth = inject(AuthService);
  const lookups = inject(LookupsService);
  lookups.loadColleges();
  return computed(() => lookups.collegeName(auth.currentUser()?.collegeCode ?? null) ?? '');
}
