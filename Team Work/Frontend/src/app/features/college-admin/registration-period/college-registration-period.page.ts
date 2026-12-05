import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCalendarDays, LucideLockKeyhole, LucidePower, LucideRotateCcw, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { CollegeRegistrationPeriod, termLabel } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { Field } from '../../../shared/field/field';
import { examDate } from '../../../shared/format/portal-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import { isNotFound, loadError, periodSentence, progressRow, writeError } from '../college-format';

export const PERIOD_DESCRIPTION = 'Registration opens and closes on these dates automatically. Use the manual control only for exceptions.';
export const PERIOD_LOAD_ERROR = 'Cannot load the registration period. Try again in a moment.';
export const PERIOD_ACTION_ERROR = 'Could not save the registration period. Try again in a moment.';
export const OVERRIDE_LOCKED_TAG = 'Manual override disabled by the University Admin';

export type OverrideAction = 'close-now' | 'reopen' | 'use-dates';

export function overrideControl(period: Pick<CollegeRegistrationPeriod, 'status' | 'manualOverride'>) {
  const closedNow = period.status === 'Closed' || period.status === 'Scheduled';
  if (period.manualOverride !== 'None') {
    return { action: 'use-dates' as OverrideAction, label: 'Return to automatic dates', icon: 'rotate', danger: false,
      title: 'Return to automatic dates?', body: 'Registration will follow the saved dates again.', confirmLabel: 'Use dates' };
  }
  if (closedNow) {
    return { action: 'reopen' as OverrideAction, label: 'Reopen now', icon: 'power', danger: false,
      title: 'Reopen registration now?', body: 'Students will be able to add and remove courses immediately, outside the saved dates.', confirmLabel: 'Reopen' };
  }
  return { action: 'close-now' as OverrideAction, label: 'Close now', icon: 'power', danger: true,
    title: 'Close registration now?', body: 'Students will not be able to add or remove courses until you reopen registration.', confirmLabel: 'Close registration' };
}

export function periodDateText(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? examDate(value) : value;
}

@Component({
  selector: 'app-college-registration-period-page',
  imports: [PageHeading, PageHeadingAction, StatusPill, Field, Confirm, Notice, LucideSave, LucideCalendarDays, LucidePower, LucideRotateCcw, LucideLockKeyhole, LucideAlertTriangle],
  templateUrl: './college-registration-period.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeRegistrationPeriodPage {
  private readonly service = inject(CollegeAdminService);
  private readonly permissions = inject(PermissionsService);
  private readonly collegeName = injectCollegeName();

  protected readonly description = PERIOD_DESCRIPTION;
  protected readonly lockedTag = OVERRIDE_LOCKED_TAG;
  protected readonly data = signal<CollegeRegistrationPeriod | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly opensAt = signal('');
  protected readonly closesAt = signal('');
  protected readonly fieldErrors = signal<Record<string, string>>({});
  protected readonly saved = signal(false);
  protected readonly confirming = signal(false);
  protected readonly notice = signal('');
  private savedTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly eyebrow = computed(() => {
    const data = this.data();
    return [this.collegeName(), data ? termLabel(data.term) : ''].filter(Boolean).join(' · ');
  });
  protected readonly sentence = computed(() => {
    const data = this.data();
    return data ? periodSentence(data) : '';
  });
  protected readonly control = computed(() => {
    const data = this.data();
    return data ? overrideControl(data) : null;
  });
  protected readonly overrideLocked = computed(() => this.permissions.loaded() && !this.permissions.can('college.overrideRegistration'));
  protected readonly progress = computed(() =>
    (this.data()?.progress ?? []).map((row) => {
      const { pct, notRegistered } = progressRow(row);
      return { level: row.level, pct, text: `${row.registered} / ${row.total} registered · ${pct}%`, notRegistered: `${notRegistered} not registered` };
    }),
  );
  protected readonly opensText = computed(() => periodDateText(this.opensAt()));
  protected readonly closesText = computed(() => periodDateText(this.closesAt()));

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.savedTimer) clearTimeout(this.savedTimer);
    });
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.registrationPeriod().subscribe({
      next: (data) => {
        this.show(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.data.set(null);
        this.error.set(loadError(error, PERIOD_LOAD_ERROR));
      },
    });
  }

  private show(data: CollegeRegistrationPeriod): void {
    this.data.set(data);
    this.opensAt.set(data.opensAt ?? '');
    this.closesAt.set(data.closesAt ?? '');
  }

  protected onDate(field: 'opensAt' | 'closesAt', event: Event): void {
    (field === 'opensAt' ? this.opensAt : this.closesAt).set((event.target as HTMLInputElement).value);
  }

  protected save(): void {
    this.fieldErrors.set({});
    this.service.saveRegistrationPeriod({ opensAt: this.opensAt() || null, closesAt: this.closesAt() || null }).subscribe({
      next: (data) => {
        this.show(data);
        this.saved.set(true);
        if (this.savedTimer) clearTimeout(this.savedTimer);
        this.savedTimer = setTimeout(() => this.saved.set(false), 2000);
      },
      error: (error: unknown) => {
        if (isApiError(error) && error.fieldErrors && (error.fieldErrors['opensAt'] || error.fieldErrors['closesAt'])) this.fieldErrors.set(error.fieldErrors);
        else this.notice.set(writeError(withPermissionSentence(error, 'college.registrationPeriod'), PERIOD_ACTION_ERROR));
      },
    });
  }

  protected confirmOverride(): void {
    const control = this.control();
    this.confirming.set(false);
    if (!control) return;
    this.service.overrideRegistration(control.action).subscribe({
      next: () => this.reload(),
      error: (error: unknown) => this.notice.set(isNotFound(error) ? PERIOD_ACTION_ERROR : writeError(withPermissionSentence(error, 'college.overrideRegistration'), PERIOD_ACTION_ERROR)),
    });
  }

  private reload(): void {
    this.service.registrationPeriod().subscribe({
      next: (data) => this.show(data),
      error: (error: unknown) => this.notice.set(writeError(error, PERIOD_LOAD_ERROR)),
    });
  }
}
