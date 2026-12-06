import { permissionSentence } from '../../../core/api/permission-sentences';
import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { StudentContactUpdate, StudentProfile } from '../../../models';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { ProfileSummary } from '../../../shared/profile-summary/profile-summary';
import { StudentService } from '../student.service';
import { initials } from '../../../layout/display-name';
import { collegeImages, departmentLabel, display, longDate } from '../student-format';
import { ContactRule, ruleErrors } from '../../../shared/format/contact-rules';

export const PROFILE_LOAD_ERROR = 'Cannot load your profile. Try again in a moment.';
export const PROFILE_SAVE_ERROR = 'Could not save your contact details. Try again in a moment.';
export const MOBILE_REQUIRED = 'Mobile is required.';
export const CITY_REQUIRED = 'City is required.';
export const SAVED_LABEL_MS = 2200;

type ContactKey = keyof StudentContactUpdate;
interface ContactField {
  key: ContactKey | 'email';
  label: string;
  testId?: string;
  maxLength?: number;
}
const CONTACT_FIELDS: readonly ContactField[] = [
  { key: 'address', label: 'Address', testId: 'input-profile-address', maxLength: 250 },
  { key: 'city', label: 'City', testId: 'input-profile-city', maxLength: 50 },
  { key: 'mobile', label: 'Mobile', testId: 'input-profile-mobile', maxLength: 20 },
  { key: 'homePhone', label: 'Home Phone', testId: 'input-profile-home-phone', maxLength: 20 },
  { key: 'email', label: 'University Email' },
  { key: 'emergencyName', label: 'Emergency Contact', testId: 'input-profile-emergency-contact', maxLength: 150 },
  { key: 'emergencyPhone', label: 'Emergency Phone', testId: 'input-profile-emergency-phone', maxLength: 20 },
];

type ContactForm = Record<ContactKey, string>;

function formOf(profile: StudentProfile): ContactForm {
  return {
    address: profile.address ?? '',
    city: profile.city ?? '',
    mobile: profile.mobile ?? '',
    homePhone: profile.homePhone ?? '',
    emergencyName: profile.emergencyName ?? '',
    emergencyPhone: profile.emergencyPhone ?? '',
  };
}

function optional(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

@Component({
  selector: 'app-student-profile-page',
  imports: [NgTemplateOutlet, PageHeading, PageHeadingAction, ProfileSummary, LucideSave, LucideLockKeyhole, LucideAlertTriangle],
  templateUrl: './student-profile.page.html',
  styles: ':host { display: contents; }',
})
export class StudentProfilePage {
  private readonly service = inject(StudentService);
  private readonly permissions = inject(PermissionsService);

  protected readonly profile = signal<StudentProfile | null>(null);
  protected readonly loadError = signal('');
  protected readonly form = signal<ContactForm>(formOf({} as StudentProfile));
  protected readonly saved = signal<ContactForm>(formOf({} as StudentProfile));
  protected readonly fieldErrors = signal<Partial<Record<ContactKey, string>>>({});
  protected readonly saveError = signal('');
  protected readonly saving = signal(false);
  protected readonly justSaved = signal(false);

  protected readonly canEdit = computed(() => this.permissions.can('student.editContact'));
  protected readonly contactFields = CONTACT_FIELDS;
  protected readonly display = display;

  protected readonly view = computed(() => {
    const profile = this.profile();
    if (!profile) return null;
    const saved = this.saved();
    const department = departmentLabel(profile.departmentName);
    return {
      initials: initials(profile.nameEn),
      note: `${profile.level} · ${department}`,
      cover: collegeImages(profile.collegeCode).photo,
      personal: [
        ['Arabic Name', profile.nameAr],
        ['English Name', profile.nameEn],
        ['University ID', profile.loginID],
        ['Gender', profile.gender],
        ['Nationality', profile.nationality],
        ['Date of Birth', profile.dateOfBirth ? longDate(profile.dateOfBirth) : null],
        ['Place of Birth', profile.placeOfBirth],
        ['National ID / Passport No.', profile.nationalIDMasked],
      ],
      family: [
        ['Guardian Name', profile.guardianName],
        ['Guardian Occupation', profile.guardianOccupation],
        ['City', saved.city],
        ['Address', saved.address],
        ['Home Phone', saved.homePhone],
        ['Mobile', profile.guardianMobile],
      ],
      qualification: [
        ['Qualification', profile.certificateType],
        ['Graduation Year', profile.graduationYear],
        ['School', profile.schoolName],
        ['Percentage', profile.previousScore === null || profile.previousScore === undefined ? null : `${profile.previousScore}%`],
      ],
      academic: [
        ['College', profile.collegeNameEn],
        ['Department', department],
        ['Level', profile.level],
        ['Status', profile.academicStatus],
        ['Academic Advisor', profile.advisorName ?? 'Not assigned'],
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
      error: () => this.loadError.set(PROFILE_LOAD_ERROR),
    });
  }

  protected contactValue(key: ContactField['key']): string {
    return key === 'email' ? (this.profile()?.email ?? '') : this.form()[key];
  }

  protected savedContactValue(key: ContactField['key']): string {
    return key === 'email' ? (this.profile()?.email ?? '') : this.saved()[key];
  }

  protected errorOf(key: ContactField['key']): string | undefined {
    return key === 'email' ? undefined : this.fieldErrors()[key];
  }

  protected edit(key: ContactField['key'], value: string): void {
    if (key === 'email') return;
    this.form.update((form) => ({ ...form, [key]: value }));
  }

  protected save(): void {
    if (!this.canEdit() || this.saving()) return;
    const form = this.form();
    const errors: Partial<Record<ContactKey, string>> = {};
    if (!form.mobile.trim()) errors.mobile = MOBILE_REQUIRED;
    if (!form.city.trim()) errors.city = CITY_REQUIRED;
    const formatErrors = ruleErrors(form, {
      mobile: ContactRule.Mobile,
      homePhone: ContactRule.Phone,
      city: ContactRule.City,
      emergencyPhone: ContactRule.Mobile,
    });
    for (const [key, message] of Object.entries(formatErrors) as [ContactKey, string][]) errors[key] ??= message;
    this.fieldErrors.set(errors);
    this.saveError.set('');
    if (Object.keys(errors).length) return;

    const body: StudentContactUpdate = {
      mobile: form.mobile.trim(),
      address: optional(form.address),
      city: form.city.trim(),
      homePhone: optional(form.homePhone),
      emergencyName: optional(form.emergencyName),
      emergencyPhone: optional(form.emergencyPhone),
    };
    this.saving.set(true);
    this.service.saveContact(body).subscribe({
      next: () => {
        this.saving.set(false);
        const savedForm: ContactForm = {
          mobile: body.mobile,
          address: body.address ?? '',
          city: body.city,
          homePhone: body.homePhone ?? '',
          emergencyName: body.emergencyName ?? '',
          emergencyPhone: body.emergencyPhone ?? '',
        };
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
          this.saveError.set(permissionSentence(error, 'student.editContact') ?? PROFILE_SAVE_ERROR);
        }
      },
    });
  }
}
