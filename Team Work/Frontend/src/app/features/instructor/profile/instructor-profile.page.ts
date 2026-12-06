import { permissionSentence } from '../../../core/api/permission-sentences';
import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { InstructorContactUpdate, InstructorProfile, academicRankLabel } from '../../../models';
import { instructorInitials } from '../../../layout/display-name';
import { collegeImages, display } from '../../../shared/format/portal-format';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { ProfileSummary } from '../../../shared/profile-summary/profile-summary';
import { InstructorService } from '../instructor.service';
import { profileDate } from '../instructor-format';
import { ContactRule, ruleErrors } from '../../../shared/format/contact-rules';

export const INSTRUCTOR_PROFILE_LOAD_ERROR = 'Cannot load your profile. Try again in a moment.';
export const INSTRUCTOR_PROFILE_SAVE_ERROR = 'Could not save your contact details. Try again in a moment.';
export const MOBILE_REQUIRED = 'Mobile is required.';
export const SAVED_LABEL_MS = 2200;

type ContactKey = keyof InstructorContactUpdate;
interface ContactField {
  key: ContactKey;
  label: string;
  testId: string;
  maxLength: number;
}
const CONTACT_FIELDS: readonly ContactField[] = [
  { key: 'mobile', label: 'Mobile', testId: 'input-instructor-mobile', maxLength: 20 },
  { key: 'office', label: 'Office', testId: 'input-instructor-office', maxLength: 50 },
  { key: 'emergencyName', label: 'Emergency Contact', testId: 'input-instructor-emergency-contact', maxLength: 150 },
  { key: 'emergencyPhone', label: 'Emergency Phone', testId: 'input-instructor-emergency-phone', maxLength: 20 },
];

type ContactForm = Record<ContactKey, string>;

function formOf(profile: Partial<InstructorProfile>): ContactForm {
  return { mobile: profile.mobile ?? '', office: profile.office ?? '', emergencyName: profile.emergencyName ?? '', emergencyPhone: profile.emergencyPhone ?? '' };
}

function optional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function contactBody(form: ContactForm): InstructorContactUpdate {
  return { mobile: form.mobile.trim(), office: optional(form.office), emergencyName: optional(form.emergencyName), emergencyPhone: optional(form.emergencyPhone) };
}

@Component({
  selector: 'app-instructor-profile-page',
  imports: [NgTemplateOutlet, PageHeading, PageHeadingAction, ProfileSummary, LucideSave, LucideLockKeyhole, LucideAlertTriangle],
  templateUrl: './instructor-profile.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorProfilePage {
  private readonly service = inject(InstructorService);
  private readonly permissions = inject(PermissionsService);

  protected readonly profile = signal<InstructorProfile | null>(null);
  protected readonly loadError = signal('');
  protected readonly form = signal<ContactForm>(formOf({}));
  protected readonly saved = signal<ContactForm>(formOf({}));
  protected readonly fieldErrors = signal<Partial<Record<ContactKey, string>>>({});
  protected readonly saveError = signal('');
  protected readonly saving = signal(false);
  protected readonly justSaved = signal(false);

  protected readonly canEdit = computed(() => this.permissions.can('instructor.editContact'));
  protected readonly contactFields = CONTACT_FIELDS;
  protected readonly display = display;

  protected readonly view = computed(() => {
    const profile = this.profile();
    if (!profile) return null;
    const rank = academicRankLabel(profile.academicRank);
    return {
      initials: instructorInitials(profile.nameEn),
      note: `${rank} · ${profile.departmentName}`,
      cover: collegeImages(profile.collegeCode).photo,
      personal: [
        ['Arabic Name', profile.nameAr],
        ['English Name', profile.nameEn],
        ['Instructor ID', profile.loginID],
        ['Gender', profile.gender],
        ['Nationality', profile.nationality],
        ['Date of Birth', profile.dateOfBirth ? profileDate(profile.dateOfBirth) : null],
        ['National ID', profile.nationalIDMasked],
      ],
      academic: [
        ['College', profile.collegeNameEn],
        ['Department', profile.departmentName],
        ['Academic Rank', rank],
        ['Specialization', profile.specialization],
        ['Advising', `${profile.adviseeCount} students · all levels`],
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
    this.service.profile().subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.form.set(formOf(profile));
        this.saved.set(formOf(profile));
      },
      error: () => this.loadError.set(INSTRUCTOR_PROFILE_LOAD_ERROR),
    });
  }

  protected edit(key: ContactKey, value: string): void {
    this.form.update((form) => ({ ...form, [key]: value }));
  }

  protected save(): void {
    if (!this.canEdit() || this.saving()) return;
    const form = this.form();
    const errors: Partial<Record<ContactKey, string>> = {};
    if (!form.mobile.trim()) errors.mobile = MOBILE_REQUIRED;
    const formatErrors = ruleErrors(form, { mobile: ContactRule.Mobile, emergencyPhone: ContactRule.Mobile });
    for (const [key, message] of Object.entries(formatErrors) as [ContactKey, string][]) errors[key] ??= message;
    this.fieldErrors.set(errors);
    this.saveError.set('');
    if (Object.keys(errors).length) return;

    const body = contactBody(form);
    this.saving.set(true);
    this.service.saveContact(body).subscribe({
      next: () => {
        this.saving.set(false);
        const savedForm: ContactForm = { mobile: body.mobile, office: body.office ?? '', emergencyName: body.emergencyName ?? '', emergencyPhone: body.emergencyPhone ?? '' };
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
          this.saveError.set(permissionSentence(error, 'instructor.editContact') ?? INSTRUCTOR_PROFILE_SAVE_ERROR);
        }
      },
    });
  }
}
