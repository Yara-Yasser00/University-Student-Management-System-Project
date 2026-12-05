import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideCheckCircle2, LucideLockKeyhole, LucidePencil, LucideRotateCcw, LucideSend } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { CollegeResultDetail, CollegeResultStudent, GradebookStatus, usedGradeKeys } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { DeprivedTag } from '../../../shared/deprived-tag/deprived-tag';
import { FAILED_LEGEND, PASSED_LEGEND } from '../../../shared/format/grading-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { GRADE_LABELS, GRADE_STEPS, PUBLISHED_RESULTS_NOTE, limitTotal, stepOf } from '../../instructor/grades/gradebook-format';
import { CollegeAdminService } from '../college-admin.service';
import { correctionTime, countText, isNotFound, loadError, markText, writeError } from '../college-format';
import { CorrectionDialog } from './correction-dialog';

export const RESULT_LOAD_ERROR = 'Cannot load these results. Try again in a moment.';
export const RESULT_ACTION_ERROR = 'Could not save this change. Try again in a moment.';
export const RETURN_REASON_MAX = 300;

@Component({
  selector: 'app-college-result-detail-page',
  imports: [
    PageHeading, PageHeadingAction, StatusPill, PersonCell, Confirm, Notice, CorrectionDialog, DeprivedTag,
    LucideArrowLeft, LucideRotateCcw, LucideCheckCircle2, LucideSend, LucidePencil, LucideLockKeyhole, LucideAlertTriangle,
  ],
  templateUrl: './college-result-detail.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeResultDetailPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly labels = GRADE_LABELS;
  protected readonly steps = GRADE_STEPS;
  protected readonly legend = { passed: PASSED_LEGEND, failed: FAILED_LEGEND };
  protected readonly mark = markText;
  protected readonly time = correctionTime;
  protected readonly reasonMax = RETURN_REASON_MAX;

  protected readonly data = signal<CollegeResultDetail | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly info = signal('');
  protected readonly notice = signal('');
  protected readonly noticeTitle = signal('');
  protected readonly dialog = signal<'approve' | 'publish' | 'return' | null>(null);
  protected readonly reason = signal('');
  protected readonly reasonError = signal('');
  protected readonly returnError = signal('');
  protected readonly busy = signal(false);
  protected readonly correcting = signal<CollegeResultStudent | null>(null);

  protected readonly status = computed(() => this.data()?.status ?? null);
  protected readonly columns = computed(() => {
    const data = this.data();
    return data ? usedGradeKeys(data.limits) : [];
  });
  protected readonly totalMax = computed(() => {
    const data = this.data();
    return data ? limitTotal(data.limits) : 0;
  });
  protected readonly markWidth = computed(() => 45 / Math.max(1, this.columns().length));
  protected readonly eyebrow = computed(() => {
    const data = this.data();
    return data ? `Results · ${data.course.level}` : '';
  });
  protected readonly title = computed(() => {
    const data = this.data();
    return data ? `${data.course.courseCode} · ${data.course.courseName}` : '';
  });
  protected readonly description = computed(() => {
    const data = this.data();
    return data ? `Instructor: ${data.instructorName} · ${countText(data.course.creditHours, 'credit hour')} · ${countText(data.students.length, 'student')}` : '';
  });
  protected readonly stepIndex = computed(() => {
    const status = this.status();
    return status ? stepOf(status as GradebookStatus) : -1;
  });
  protected readonly canReturn = computed(() => this.reason().trim().length > 0 && !this.busy());
  protected readonly returnBody = computed(() => `The course goes back to Draft and ${this.data()?.instructorName || 'the instructor'} can edit the grades again. Tell them what to fix.`);
  protected readonly approveBody = computed(() => `Results for ${this.data()?.course.courseCode ?? ''} will be approved. They stay hidden from students until you publish them.`);
  protected readonly publishedNote = PUBLISHED_RESULTS_NOTE;
  protected readonly publishBody = computed(() => {
    const data = this.data();
    return data ? `${countText(data.students.length, 'student')}: each sees the ${data.course.courseCode} results once all of his or her courses in this term are published.` : '';
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.id = params.get('offeringID') ?? '';
      this.dialog.set(null);
      this.correcting.set(null);
      this.info.set('');
      this.notice.set('');
      this.data.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.resultDetail(this.id).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.data.set(null);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, RESULT_LOAD_ERROR));
      },
    });
  }

  private reload(): void {
    this.service.resultDetail(this.id).subscribe({ next: (data) => this.data.set(data), error: () => undefined });
  }

  protected back(): void {
    void this.router.navigateByUrl('/admin/college/results');
  }

  protected openReturn(): void {
    this.info.set('');
    this.reason.set('');
    this.reasonError.set('');
    this.returnError.set('');
    this.dialog.set('return');
  }

  protected openConfirm(kind: 'approve' | 'publish'): void {
    this.info.set('');
    this.dialog.set(kind);
  }

  protected typeReason(event: Event): void {
    this.reason.set((event.target as HTMLTextAreaElement).value);
    this.reasonError.set('');
  }

  protected confirmAction(kind: 'approve' | 'publish'): void {
    const data = this.data();
    if (!data) return;
    this.dialog.set(null);
    const request = kind === 'approve' ? this.service.approveResults(data.course.offeringID) : this.service.publishResults(data.course.offeringID);
    request.subscribe({
      next: (answer) => {
        this.data.set(answer);
        this.info.set(kind === 'approve' ? 'Results approved. Publish them when you are ready.' : 'Results published to students.');
      },
      error: (error: unknown) => this.refused(error, kind),
    });
  }

  protected confirmReturn(): void {
    const data = this.data();
    const reason = this.reason().trim();
    if (!data || !reason || this.busy()) return;
    this.busy.set(true);
    this.returnError.set('');
    this.service.returnResults(data.course.offeringID, reason).subscribe({
      next: (answer) => {
        this.busy.set(false);
        this.dialog.set(null);
        this.data.set(answer);
        this.info.set('Results returned to the instructor.');
      },
      error: (error: unknown) => {
        this.busy.set(false);
        const fieldReason = isApiError(error) && error.status === 400 ? error.fieldErrors?.['reason'] : undefined;
        if (fieldReason) {
          this.reasonError.set(fieldReason);
          return;
        }
        this.returnError.set(writeError(withPermissionSentence(error, 'college.approveResults'), RESULT_ACTION_ERROR));
        if (isApiError(error) && error.status === 409) this.reload();
      },
    });
  }

  private refused(error: unknown, kind: 'approve' | 'publish'): void {
    this.noticeTitle.set(kind === 'approve' ? 'Cannot approve results' : 'Cannot publish results');
    this.notice.set(writeError(withPermissionSentence(error, kind === 'approve' ? 'college.approveResults' : 'college.publishResults'), RESULT_ACTION_ERROR));
    if (isApiError(error) && error.status === 409) this.reload();
  }

  protected corrected(answer: CollegeResultDetail, name: string): void {
    this.correcting.set(null);
    this.data.set(answer);
    this.info.set(`Grades corrected for ${name}.`);
  }

  protected conflict(message: string): void {
    this.correcting.set(null);
    this.noticeTitle.set('');
    this.notice.set(message);
    this.reload();
  }

  protected stepClass(index: number): string {
    const current = this.stepIndex();
    return index < current ? 'done' : index === current ? 'current' : '';
  }

}
