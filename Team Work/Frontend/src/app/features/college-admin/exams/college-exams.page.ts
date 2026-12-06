import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCheckCircle2, LucideClock3, LucideLockKeyhole, LucidePencil, LucidePlus, LucideSave, LucideSend, LucideUsers } from '@lucide/angular';
import { ACADEMIC_LEVEL_ORDER, AcademicLevel, CollegeExam, CollegeExams, ExamType, PublicationStatus, termLabel } from '../../../models';
import { isApiError } from '../../../core/api/api-error';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { examDate, shortTime } from '../../../shared/format/portal-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import {
  ALL_CHANGES_SAVED,
  EXAM_TYPES,
  conflictBannerText,
  conflictCodes,
  examConflictsRefusal,
  countText,
  examSeatsText,
  loadError,
  scheduleStatusClass,
  scheduleStatusText,
  seatsAssignedText,
  writeError,
} from '../college-format';
import { ExamFormDialog } from './exam-form-dialog';

export const EXAMS_DESCRIPTION = 'Schedule midterm and final exams, assign rooms, committees and seat numbers, then publish to students.';
export const EXAMS_LOAD_ERROR = 'Cannot load the exams. Try again in a moment.';
export const EXAMS_ACTION_ERROR = 'Could not save this change. Try again in a moment.';
export const EXAM_COMPLETED_TITLE = 'Completed exam, cannot be edited';
export const EXAMS_PUBLISH_BODY = 'Students will see their exam dates, rooms and committees. Seat numbers appear for exams where they are assigned.';

@Component({
  selector: 'app-college-exams-page',
  imports: [
    PageHeading, PageHeadingAction, StatusPill, EmptyState, Notice, Confirm, ExamFormDialog,
    LucideSave, LucideSend, LucidePlus, LucidePencil, LucideLockKeyhole, LucideUsers, LucideCheckCircle2, LucideAlertTriangle,
  ],
  templateUrl: './college-exams.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeExamsPage {
  private readonly service = inject(CollegeAdminService);
  private readonly collegeName = injectCollegeName();

  protected readonly description = EXAMS_DESCRIPTION;
  protected readonly publishBody = EXAMS_PUBLISH_BODY;
  protected readonly completedTitle = EXAM_COMPLETED_TITLE;
  protected readonly types = EXAM_TYPES;
  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly emptyIcon = LucideClock3;
  protected readonly examDate = examDate;
  protected readonly short = shortTime;
  protected readonly seatsText = examSeatsText;

  protected readonly type = signal<ExamType>('Midterm');
  protected readonly level = signal<AcademicLevel | ''>('');
  protected readonly data = signal<CollegeExams | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly published = computed(() => this.data()?.statuses?.[this.type()] === PublicationStatus.Published);
  protected readonly info = signal('');
  protected readonly notice = signal('');
  protected readonly confirmPublish = signal(false);
  protected readonly dialog = signal<'add' | CollegeExam | null>(null);
  private requestNumber = 0;

  protected readonly eyebrow = computed(() => {
    const data = this.data();
    return [this.collegeName(), data ? termLabel(data.term) : ''].filter(Boolean).join(' · ');
  });
  protected readonly tabs = computed(() => {
    const statuses = this.data()?.statuses;
    return this.types.map((type) => ({
      type,
      active: type === this.type(),
      text: statuses ? scheduleStatusText(statuses[type]) : '',
      cls: statuses ? scheduleStatusClass(statuses[type]) : '',
    }));
  });
  protected readonly statusText = computed(() => {
    const data = this.data();
    return data ? scheduleStatusText(data.status) : '';
  });
  protected readonly conflicts = computed(() => (this.data()?.conflicts ?? []).filter((item) => !!item.message?.trim()));
  protected readonly bannerText = computed(() => conflictBannerText(this.conflicts().length));
  protected readonly rows = computed(() => {
    const marked = conflictCodes(this.conflicts());
    return (this.data()?.exams ?? []).map((exam) => ({ exam, conflict: marked.has(exam.courseCode), code: exam.courseCode.replace(' ', '-') }));
  });
  protected readonly countText = computed(() => countText(this.data()?.exams.length ?? 0, 'exam'));
  protected readonly dialogExam = computed(() => {
    const open = this.dialog();
    return open && open !== 'add' ? open : null;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    const number = ++this.requestNumber;
    this.service.exams(this.type(), this.level()).subscribe({
      next: (data) => {
        if (number !== this.requestNumber) return;
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        if (number !== this.requestNumber) return;
        this.loading.set(false);
        this.data.set(null);
        this.error.set(loadError(error, EXAMS_LOAD_ERROR));
      },
    });
  }

  private refresh(): void {
    const number = ++this.requestNumber;
    this.service.exams(this.type(), this.level()).subscribe({
      next: (data) => {
        if (number === this.requestNumber) this.data.set(data);
      },
      error: (error: unknown) => {
        if (number === this.requestNumber) this.notice.set(writeError(error, EXAMS_LOAD_ERROR));
      },
    });
  }

  protected selectType(type: ExamType): void {
    if (type === this.type() && this.data()) return;
    this.type.set(type);
    this.info.set('');
    this.load();
  }

  protected selectLevel(event: Event): void {
    this.level.set((event.target as HTMLSelectElement).value as AcademicLevel | '');
    this.load();
  }

  protected saveDraft(): void {
    this.info.set(ALL_CHANGES_SAVED);
  }

  protected assignSeats(): void {
    const ids = (this.data()?.exams ?? []).map((exam) => exam.examID);
    if (!ids.length) return;
    this.info.set('');
    this.service.assignSeats(this.type(), ids).subscribe({
      next: ({ assignedCount }) => {
        this.info.set(seatsAssignedText(assignedCount));
        this.refresh();
      },
      error: (error: unknown) => this.notice.set(writeError(withPermissionSentence(error, 'college.exams'), EXAMS_ACTION_ERROR)),
    });
  }

  protected publish(): void {
    const type = this.type();
    this.confirmPublish.set(false);
    this.service.publishExams(type).subscribe({
      next: () => {
        this.info.set(`${type} timetable published to students.`);
        this.refresh();
      },
      error: (error: unknown) => {
        this.notice.set(examConflictsRefusal(withPermissionSentence(error, 'college.exams'), EXAMS_ACTION_ERROR));
        if (isApiError(error) && error.code === 'conflicts_exist') this.refresh();
      },
    });
  }

  protected openAdd(): void {
    this.info.set('');
    this.dialog.set('add');
  }

  protected openEdit(exam: CollegeExam): void {
    this.info.set('');
    this.dialog.set(exam);
  }

  protected saved(): void {
    this.dialog.set(null);
    this.refresh();
  }
}
