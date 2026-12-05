import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCheckCircle2, LucideRotateCcw, LucideSend } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { AuthService } from '../../../core/auth/auth.service';
import { AdvisorDecision, RegistrationForm } from '../../../models';
import { EMPTY_VALUE, collegeImages, departmentLabel } from '../../../shared/format/portal-format';
import { COLLEGE_LOGO } from '../../../shared/hero-banner/college-images';
import { Modal } from '../../../shared/modal/modal';
import { InstructorService } from '../instructor.service';
import { ADVISOR_NOTE_MAX, decisionBlock, decisionDate, gpaText, groupLabel } from '../advising/advising-format';
import { FitScale } from '../../../shared/fit-scale/fit-scale';

export const FORM_LOAD_ERROR = 'Cannot load the registration form. Try again in a moment.';
export const DECISION_ERROR = 'Cannot save the decision. Try again in a moment.';
export const FORM_NOT_SAVED = 'This student has not saved a registration form for this term.';

@Component({
  selector: 'app-advisee-form-review',
  imports: [Modal, FitScale, LucideAlertTriangle, LucideCheckCircle2, LucideRotateCcw, LucideSend],
  templateUrl: './advisee-form-review.html',
  styles: ':host { display: contents; }',
})
export class AdviseeFormReview implements OnInit {
  private readonly service = inject(InstructorService);
  private readonly auth = inject(AuthService);

  readonly studentID = input.required<number>();
  readonly term = input.required<{ academicYear: string; termName: string }>();
  readonly closed = output<void>();

  protected readonly noteMax = ADVISOR_NOTE_MAX;
  protected readonly huLogo = COLLEGE_LOGO.HU;
  protected readonly notSavedText = FORM_NOT_SAVED;

  protected readonly form = signal<RegistrationForm | null>(null);
  protected readonly loadError = signal('');
  protected readonly busy = signal(false);
  protected readonly actionError = signal('');
  protected readonly asking = signal(false);
  protected readonly noteDraft = signal('');
  protected readonly noteError = signal('');

  protected readonly canSend = computed(() => this.noteDraft().trim().length > 0 && !this.busy());

  protected readonly view = computed(() => {
    const form = this.form();
    if (!form) return null;
    const term = this.term();
    const hasDepartment = form.student.departmentName !== null;
    const decision = form.decision;
    return {
      eyebrow: `Academic advising · ${term.academicYear} · ${term.termName} Term`,
      yearLine: `Academic Year ${term.academicYear} · ${term.termName} Term`,
      collegeLogo: collegeImages(this.auth.currentUser()?.collegeCode ?? null).logo,
      collegeName: form.student.collegeNameEn,
      info: [
        ['Student Name', form.student.nameEn],
        ['Student ID', form.student.loginID],
        ['Level', form.student.level],
        ['Department', departmentLabel(form.student.departmentName)],
        ['Cumulative GPA', gpaText(form.cumulativeGPA)],
        ['Allowed Credit Hours', String(form.allowedHours)],
        ['Academic Advisor', form.advisor?.name ?? EMPTY_VALUE],
        ['Advisor Email', form.advisor?.email ?? EMPTY_VALUE],
      ] as [string, string][],
      rows: form.courses.map((course) => ({
        code: course.courseCode,
        name: course.courseName,
        group: groupLabel(course.group?.groupType ?? null, course.group?.groupNumber ?? null),
        credits: course.creditHours,
      })),
      totals: `${form.registeredHours} / ${form.allowedHours}`,
      courseCount: form.courses.length,
      studentName: form.student.nameEn,
      hasDepartment,
      decision,
      block: decision ? decisionBlock(decision) : null,
      note: decision === 'ChangesRequested' ? form.advisorNote : null,
      date: decision && decision !== 'AwaitingSignature' && form.decidedAt ? decisionDate(form.decidedAt) : null,
      signature: decision === 'Approved' && form.decidedAt ? `${form.advisor?.name ?? ''} · ${decisionDate(form.decidedAt)}` : null,
    };
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    this.service.adviseeForm(this.studentID()).subscribe({
      next: (form) => this.form.set(form),
      error: (error: unknown) => this.loadError.set(isApiError(error) && error.status === 403 && error.message ? (permissionSentence(error, 'instructor.viewAdvisees') ?? error.message) : FORM_LOAD_ERROR),
    });
  }

  protected close(): void {
    this.closed.emit();
  }

  protected askChanges(): void {
    this.noteDraft.set('');
    this.noteError.set('');
    this.actionError.set('');
    this.asking.set(true);
  }

  protected cancelChanges(): void {
    this.asking.set(false);
    this.noteError.set('');
  }

  protected typeNote(event: Event): void {
    this.noteDraft.set((event.target as HTMLTextAreaElement).value);
  }

  protected approve(): void {
    this.decide('Approved', null);
  }

  protected sendChanges(): void {
    if (!this.canSend()) return;
    this.decide('ChangesRequested', this.noteDraft().trim());
  }

  protected undo(): void {
    this.decide('AwaitingSignature', null);
  }

  private decide(decision: AdvisorDecision, note: string | null): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.actionError.set('');
    this.noteError.set('');
    this.service.decide(this.studentID(), { decision, note }).subscribe({
      next: () => {
        this.asking.set(false);
        this.service.adviseeForm(this.studentID()).subscribe({
          next: (form) => {
            this.form.set(form);
            this.busy.set(false);
          },
          error: () => {
            this.busy.set(false);
            this.actionError.set(FORM_LOAD_ERROR);
          },
        });
      },
      error: (error: unknown) => {
        this.busy.set(false);
        const fieldErrors = isApiError(error) && error.status === 400 ? error.fieldErrors : undefined;
        const noteError = fieldErrors?.['note'];
        if (noteError && this.asking()) this.noteError.set(noteError);
        else this.actionError.set(noteError ?? fieldErrors?.['decision'] ?? (isApiError(error) && error.message ? (permissionSentence(error, 'instructor.viewAdvisees') ?? error.message) : DECISION_ERROR));
      },
    });
  }
}
