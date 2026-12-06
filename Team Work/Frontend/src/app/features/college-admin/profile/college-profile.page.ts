import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { AdminContactUpdate, CollegeAdminProfile } from '../../../models';
import { initials } from '../../../layout/display-name';
import { collegeImages, display } from '../../../shared/format/portal-format';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { ProfileSummary } from '../../../shared/profile-summary/profile-summary';
import { profileDate } from '../../instructor/instructor-format';
import { CollegeAdminService } from '../college-admin.service';
import { loadError } from '../college-format';
import { ContactRule, ruleErrors } from '../../../shared/format/contact-rules';

export const COLLEGE_PROFILE_LOAD_ERROR = 'Cannot load your profile. Try again in a moment.';
export const COLLEGE_PROFILE_SAVE_ERROR = 'Could not save your contact details. Try again in a moment.';
export const MOBILE_REQUIRED = 'Mobile is required.';
export const SAVED_LABEL_MS = 2000;

type ContactKey = keyof AdminContactUpdate;
type ContactForm = Record<ContactKey, string>;

const CONTACT_FIELDS: readonly { key: ContactKey; label: string; testId: string; maxLength: number }[] = [
  { key: 'mobile', label: 'Mobile', testId: 'input-admin-mobile', maxLength: 20 },
  { key: 'emergencyName', label: 'Emergency Contact', testId: 'input-admin-emergency-contact', maxLength: 150 },
  { key: 'emergencyPhone', label: 'Emergency Phone', testId: 'input-admin-emergency-phone', maxLength: 20 },
];

function formOf(profile: Partial<CollegeAdminProfile>): ContactForm {
  return { mobile: profile.mobile ?? '', emergencyName: profile.emergencyName ?? '', emergencyPhone: profile.emergencyPhone ?? '' };
}

const optional = (value: string) => value.trim() || null;

export function adminContactBody(form: ContactForm): AdminContactUpdate {
  return { mobile: form.mobile.trim(), emergencyName: optional(form.emergencyName), emergencyPhone: optional(form.emergencyPhone) };
}

@Component({
  selector: 'app-college-profile-page',
  imports: [NgTemplateOutlet, PageHeading, PageHeadingAction, ProfileSummary, LucideSave, LucideLockKeyhole, LucideAlertTriangle],
  templateUrl: './college-profile.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeProfilePage {
  private readonly service = inject(CollegeAdminService);

  protected readonly profile = signal<CollegeAdminProfile | null>(null);
  protected readonly loadError = signal('');
  protected readonly loading = signal(false);
  protected readonly form = signal<ContactForm>(formOf({}));
  protected readonly saved = signal<ContactForm>(formOf({}));
  protected readonly fieldErrors = signal<Partial<Record<ContactKey, string>>>({});
  protected readonly saveError = signal('');
  protected readonly saving = signal(false);
  protected readonly justSaved = signal(false);
  protected readonly contactFields = CONTACT_FIELDS;
  protected readonly display = display;

  protected readonly view = computed(() => {
    const profile = this.profile();
    if (!profile) return null;
    return {
      initials: initials(profile.nameEn),
      note: `College Administrator · ${profile.collegeNameEn}`,
      cover: collegeImages(profile.collegeCode).photo,
      personal: [
        ['Arabic Name', profile.nameAr],
        ['English Name', profile.nameEn],
        ['Admin ID', profile.loginID],
        ['Gender', profile.gender],
        ['Nationality', profile.nationality],
        ['National ID', profile.nationalIDMasked],
      ],
      administrative: [
        ['College', profile.collegeNameEn],
        ['Position', 'College Administrator'],
        ['Appointed', profile.appointedAt ? profileDate(profile.appointedAt) : null],
        ['Status', profile.status],
      ],
    } as const;
  });

  private savedTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.savedTimer));
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    this.loading.set(true);
    this.service.profile().subscribe({
      next: (profile) => {
        this.loading.set(false);
        this.profile.set(profile);
        this.form.set(formOf(profile));
        this.saved.set(formOf(profile));
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.loadError.set(loadError(error, COLLEGE_PROFILE_LOAD_ERROR));
      },
    });
  }

  protected edit(key: ContactKey, value: string): void {
    this.form.update((form) => ({ ...form, [key]: value }));
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    const errors: Partial<Record<ContactKey, string>> = {};
    if (!form.mobile.trim()) errors.mobile = MOBILE_REQUIRED;
    const formatErrors = ruleErrors(form, { mobile: ContactRule.Mobile, emergencyPhone: ContactRule.Mobile });
    for (const [key, message] of Object.entries(formatErrors) as [ContactKey, string][]) errors[key] ??= message;
    this.fieldErrors.set(errors);
    this.saveError.set('');
    if (Object.keys(errors).length) return;

    const body = adminContactBody(form);
    this.saving.set(true);
    this.service.saveContact(body).subscribe({
      next: () => {
        this.saving.set(false);
        const savedForm = formOf(body);
        this.saved.set(savedForm);
        this.form.set(savedForm);
        this.justSaved.set(true);
        clearTimeout(this.savedTimer);
        this.savedTimer = setTimeout(() => this.justSaved.set(false), SAVED_LABEL_MS);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (isApiError(error) && error.status === 400 && error.fieldErrors && Object.keys(error.fieldErrors).length) {
          this.fieldErrors.set(error.fieldErrors as Partial<Record<ContactKey, string>>);
        } else {
          this.saveError.set(COLLEGE_PROFILE_SAVE_ERROR);
        }
      },
    });
  }
}
