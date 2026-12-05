import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCheckCircle2, LucideFileDown, LucideLockKeyhole, LucidePrinter } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { CLOCK } from '../../../core/clock';
import { TermService } from '../../../core/term/term.service';
import { CurrentTerm, RegistrationForm, termLabel } from '../../../models';
import { FitScale } from '../../../shared/fit-scale/fit-scale';
import { COLLEGE_LOGO } from '../../../shared/hero-banner/college-images';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StudentRegistrationService } from '../registration/student-registration.service';
import { EMPTY_VALUE, collegeImages, departmentLabel } from '../student-format';
import { fixedText } from '../../../shared/format/portal-format';

export const REGISTRATION_FORM_LOAD_ERROR = 'Cannot load the registration form. Try again in a moment.';
export const FORM_DESCRIPTION = 'Registration form for review and printing.';
export const DECISION_APPROVED_TEXT = 'Your academic advisor approved this registration.';
export const DECISION_CHANGES_TEXT = 'Your academic advisor requested changes.';
const GROUP_HOURS = 2;

export function formDate(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
}

@Component({
  selector: 'app-student-registration-form-page',
  imports: [PageHeading, PageHeadingAction, FitScale, LucideAlertTriangle, LucideCheckCircle2, LucideFileDown, LucideLockKeyhole, LucidePrinter],
  templateUrl: './student-registration-form.page.html',
  styles: ':host { display: contents; }',
})
export class StudentRegistrationFormPage {
  private readonly service = inject(StudentRegistrationService);
  private readonly terms = inject(TermService);
  private readonly permissions = inject(PermissionsService);
  private readonly auth = inject(AuthService);
  private readonly now = inject(CLOCK);

  protected readonly form = signal<RegistrationForm | null>(null);
  protected readonly term = signal<CurrentTerm | null>(null);
  protected readonly loadError = signal('');

  protected readonly canPrint = computed(() => this.permissions.can('student.printRegistration'));
  protected readonly description = FORM_DESCRIPTION;
  protected readonly approvedText = DECISION_APPROVED_TEXT;
  protected readonly changesText = DECISION_CHANGES_TEXT;
  protected readonly huLogo = COLLEGE_LOGO.HU;

  protected readonly view = computed(() => {
    const form = this.form();
    const term = this.term();
    if (!form || !term) return null;
    const hasDepartment = form.student.departmentName !== null;
    return {
      eyebrow: `Print form · ${termLabel(term)}`,
      yearLine: `Academic Year ${term.academicYear} · ${term.termName} Term`,
      collegeLogo: collegeImages(this.auth.currentUser()?.collegeCode ?? null).logo,
      info: [
        ['Student Name', form.student.nameEn],
        ['Student ID', form.student.loginID],
        ['Level', form.student.level],
        ['Department', departmentLabel(form.student.departmentName)],
        ['Academic Advisor', form.advisor?.name ?? EMPTY_VALUE],
        ['Advisor Email', form.advisor?.email ?? EMPTY_VALUE],
        ['Cumulative GPA', fixedText(form.cumulativeGPA)],
        ['Allowed Credit Hours', String(form.allowedHours)],
      ] as [string, string][],
      rows: form.courses.map((course) => ({
        code: course.courseCode,
        name: course.courseName,
        group: course.group ? `${course.group.groupType} ${course.group.groupNumber}` : EMPTY_VALUE,
        credits: course.creditHours,
        lectureHours: course.creditHours,
        sectionHours: course.group?.groupType === 'Section' ? GROUP_HOURS : EMPTY_VALUE,
        labHours: course.group?.groupType === 'Lab' ? GROUP_HOURS : EMPTY_VALUE,
      })),
      registeredHours: form.registeredHours,
      date: formDate(form.savedAt ? new Date(form.savedAt) : this.now()),
      hasDepartment,
      decision: form.decision,
      advisorNote: form.advisorNote,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    forkJoin({ term: this.terms.current(), form: this.service.getRegistrationForm() }).subscribe({
      next: ({ term, form }) => {
        this.term.set(term);
        this.form.set(form);
      },
      error: () => this.loadError.set(REGISTRATION_FORM_LOAD_ERROR),
    });
  }

  protected print(): void {
    window.print();
  }
}
