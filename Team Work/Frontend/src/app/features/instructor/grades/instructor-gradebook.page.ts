import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideBookOpen, LucideCheckCircle2, LucideLockKeyhole, LucideSave, LucideSearch, LucideSend, LucideUsers } from '@lucide/angular';
import { switchMap } from 'rxjs';
import { isApiError } from '../../../core/api/api-error';
import { AttendanceCourseOption, GRADE_KEYS, GradeKey, GradeMarks, Gradebook, GradebookStatus, InstructorAttendanceCourses, ResultStatus, termLabel, usedGradeKeys } from '../../../models';
import { DeprivedTag } from '../../../shared/deprived-tag/deprived-tag';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { letterResultClass, passedLabel } from '../../../shared/format/grading-format';
import { EMPTY_VALUE, display } from '../../../shared/format/portal-format';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { actionMessage, allGroupsText } from '../courses/teaching-format';
import { InstructorService } from '../instructor.service';
import { GradesBlockedDialog, GradesSubmitDialog } from './gradebook-dialogs';
import { GRADE_LABELS, GRADE_STEPS, invalidCount, isEditableStatus, isInvalidMark, limitTotal, lockedNotice, markFromInput, markHint, missingCount, runningTotal, stepOf } from './gradebook-format';

export const GRADEBOOK_LOAD_ERROR = 'Cannot load the gradebook. Try again in a moment.';
export const GRADEBOOK_ACTION_ERROR = 'Cannot save the grades. Try again in a moment.';
export const NO_GRADE_COURSES_TEXT = 'You have no courses this term.';
export const NO_GRADE_STUDENTS_TEXT = 'No students match this view.';

export const GRADEBOOK_MESSAGES = {
  draftSaved: 'Draft saved. You can keep editing until you submit.',
  submitted: 'Grades submitted to the College Admin for approval.',
} as const;

@Component({
  selector: 'app-instructor-gradebook-page',
  imports: [PageHeading, PageHeadingAction, EmptyState, DeprivedTag, GradesBlockedDialog, GradesSubmitDialog, LucideAlertTriangle, LucideCheckCircle2, LucideLockKeyhole, LucideSave, LucideSearch, LucideSend],
  templateUrl: './instructor-gradebook.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorGradebookPage {
  private readonly service = inject(InstructorService);

  protected readonly bookIcon = LucideBookOpen;
  protected readonly usersIcon = LucideUsers;
  protected readonly labels = GRADE_LABELS;
  protected readonly steps = GRADE_STEPS;
  protected readonly dash = EMPTY_VALUE;
  protected readonly texts = { noCourses: NO_GRADE_COURSES_TEXT, noStudents: NO_GRADE_STUDENTS_TEXT };

  protected readonly courses = signal<InstructorAttendanceCourses | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);

  protected readonly offeringID = signal<number | null>(null);
  protected readonly book = signal<Gradebook | null>(null);
  protected readonly bookError = signal('');
  protected readonly marks = signal<ReadonlyMap<number, GradeMarks>>(new Map());

  protected readonly query = signal('');
  protected readonly groupFilter = signal('all');
  protected readonly onlyMissing = signal(false);
  private readonly typingRows = signal<ReadonlySet<number>>(new Set());
  protected readonly message = signal('');
  protected readonly actionError = signal('');
  protected readonly fieldErrors = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly dialogOpen = signal(false);
  protected readonly busy = signal(false);

  private bookToken = 0;

  protected readonly course = computed(() => this.courses()?.courses.find((item) => item.offeringID === this.offeringID()) ?? null);

  protected readonly heading = computed(() => {
    const data = this.courses();
    if (!data) return null;
    const course = this.course();
    return { eyebrow: course ? `${termLabel(data.term)} · ${course.courseCode}` : termLabel(data.term) };
  });

  protected readonly locked = computed(() => {
    const book = this.book();
    return !book || !isEditableStatus(book.status);
  });

  protected readonly stepIndex = computed(() => stepOf(this.book()?.status ?? GradebookStatus.Draft));

  protected readonly lockedText = computed(() => {
    const book = this.book();
    return book && !isEditableStatus(book.status) ? lockedNotice(book.status) : '';
  });

  protected readonly returnReason = computed(() => {
    const book = this.book();
    return book?.status === GradebookStatus.Returned && book.returnReason ? book.returnReason : '';
  });

  protected readonly limits = computed(() => this.book()?.limits ?? null);
  protected readonly columns = computed(() => {
    const limits = this.limits();
    return limits ? usedGradeKeys(limits) : [];
  });
  protected readonly totalMax = computed(() => {
    const limits = this.limits();
    return limits ? limitTotal(limits) : 0;
  });
  protected readonly markWidth = computed(() => 55 / Math.max(1, this.columns().length));

  private readonly allRows = computed(() => {
    const book = this.book();
    if (!book) return [];
    const marks = this.marks();
    const limits = book.limits;
    const columns = usedGradeKeys(limits);
    return book.students.map((student) => {
      const row = marks.get(student.enrollmentID) ?? student.marks;
      const group = book.groupType && student.groupNumber !== null ? ` · ${book.groupType} ${student.groupNumber}` : '';
      return {
        ...student,
        marks: row,
        sub: `${student.loginID}${group}`,
        missing: missingCount(row, limits, student.deprived),
        invalid: invalidCount(row, limits),
        total: display(runningTotal(row, limits)),
        letterClass: letterResultClass(student.passed),
        result: passedLabel(student.passed),
        cells: columns.map((key) => ({
          key,
          max: limits[key],
          value: row[key],
          locked: student.deprived && key === 'final',
          invalid: isInvalidMark(key, row[key], limits),
          hint: markHint(key, row[key], limits),
          serverError: this.fieldErrors().get(`${student.enrollmentID}:${key}`) ?? '',
        })),
      };
    });
  });

  protected readonly rows = computed(() => {
    const text = this.query().toLowerCase();
    const group = this.groupFilter();
    const onlyMissing = this.onlyMissing();
    const typing = this.typingRows();
    return this.allRows().filter((row) => (group === 'all' || String(row.groupNumber) === group) && (!onlyMissing || row.missing > 0 || typing.has(row.enrollmentID)) && `${row.nameEn} ${row.loginID}`.toLowerCase().includes(text));
  });

  protected readonly missing = computed(() => this.allRows().reduce((sum, row) => sum + row.missing, 0));
  protected readonly invalid = computed(() => this.allRows().reduce((sum, row) => sum + row.invalid, 0));
  protected readonly studentsMissing = computed(() => this.allRows().filter((row) => row.missing > 0).length);
  protected readonly studentCount = computed(() => this.allRows().length);

  protected readonly groupOptions = computed(() => {
    const book = this.book();
    if (!book?.groupType || !book.groups.length) return null;
    return { all: allGroupsText(book.groupType), items: book.groups.map((group) => ({ value: String(group.groupNumber), text: `${book.groupType} ${group.groupNumber}` })) };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.attendanceCourses().subscribe({
      next: (data) => {
        this.courses.set(data);
        this.loading.set(false);
        const first = data.courses.find((item) => item.resultStatus === ResultStatus.Returned) ?? data.courses[0];
        if (first) this.selectCourse(first.offeringID);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(isApiError(error) && error.status === 403 && error.message ? error.message : GRADEBOOK_LOAD_ERROR);
      },
    });
  }

  protected courseChange(event: Event): void {
    this.selectCourse(Number((event.target as HTMLSelectElement).value));
  }

  private selectCourse(offeringID: number): void {
    this.offeringID.set(offeringID);
    this.groupFilter.set('all');
    this.onlyMissing.set(false);
    this.typingRows.set(new Set());
    this.message.set('');
    this.actionError.set('');
    this.fieldErrors.set(new Map());
    this.loadBook();
  }

  protected loadBook(): void {
    const offeringID = this.offeringID();
    if (offeringID === null) return;
    const token = ++this.bookToken;
    this.book.set(null);
    this.marks.set(new Map());
    this.bookError.set('');
    this.service.gradebook(offeringID).subscribe({
      next: (book) => {
        if (token === this.bookToken) this.showBook(book);
      },
      error: (error: unknown) => {
        if (token === this.bookToken) this.bookError.set(actionMessage(error, GRADEBOOK_LOAD_ERROR));
      },
    });
  }

  private showBook(book: Gradebook): void {
    this.book.set(book);
    this.marks.set(new Map(book.students.map((student) => [student.enrollmentID, { ...student.marks }])));
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected groupChange(event: Event): void {
    this.groupFilter.set((event.target as HTMLSelectElement).value);
  }

  protected toggleMissing(): void {
    this.onlyMissing.update((value) => !value);
    this.typingRows.set(new Set());
  }

  protected courseOptionText(item: AttendanceCourseOption): string {
    const text = `${item.courseCode} · ${item.courseName} (${item.level})`;
    return item.resultStatus === ResultStatus.Returned ? `${text} · Returned` : text;
  }

  protected leaveRow(enrollmentID: number, event: FocusEvent): void {
    const row = (event.currentTarget as HTMLElement | null) ?? null;
    const next = event.relatedTarget as Node | null;
    if (row && next && row.contains(next)) return;
    if (!this.typingRows().has(enrollmentID)) return;
    const rows = new Set(this.typingRows());
    rows.delete(enrollmentID);
    this.typingRows.set(rows);
  }

  protected update(enrollmentID: number, key: GradeKey, event: Event): void {
    const current = this.marks().get(enrollmentID);
    if (!current) return;
    const student = this.book()?.students.find((item) => item.enrollmentID === enrollmentID);
    if (!this.limits()?.[key] || (key === 'final' && student?.deprived)) return;
    const input = event.target as HTMLInputElement;
    const value = markFromInput(input.value, input.validity?.badInput ?? false, current[key]);
    if (value === current[key]) return;
    if (this.onlyMissing() && !this.typingRows().has(enrollmentID)) this.typingRows.set(new Set([...this.typingRows(), enrollmentID]));
    const next = new Map(this.marks());
    next.set(enrollmentID, { ...current, [key]: value });
    this.marks.set(next);
    this.message.set('');
    this.actionError.set('');
    const placed = `${enrollmentID}:${key}`;
    if (this.fieldErrors().has(placed)) {
      const errors = new Map(this.fieldErrors());
      errors.delete(placed);
      this.fieldErrors.set(errors);
    }
  }

  private body() {
    const limits = this.limits();
    return {
      marks: this.allRows().map((row) => ({
        enrollmentID: row.enrollmentID,
        ...(Object.fromEntries(GRADE_KEYS.map((key) => [key, !limits || limits[key] === 0 ? null : row.deprived && key === 'final' ? 0 : (row.marks[key] ?? null)])) as GradeMarks),
      })),
    };
  }

  private showSaveError(error: unknown, sent: readonly number[]): void {
    const placed = new Map<string, string>();
    const unplaced: string[] = [];
    const fieldErrors = isApiError(error) && error.status === 400 ? error.fieldErrors : undefined;
    for (const [field, text] of Object.entries(fieldErrors ?? {})) {
      const match = /^marks\[(\d+)\]\.(\w+)$/.exec(field);
      const enrollmentID = match ? sent[Number(match[1])] : undefined;
      const key = match?.[2];
      if (enrollmentID !== undefined && key && (this.columns() as readonly string[]).includes(key)) placed.set(`${enrollmentID}:${key}`, text);
      else unplaced.push(text);
    }
    this.fieldErrors.set(placed);
    this.actionError.set([actionMessage(withPermissionSentence(error, 'instructor.enterGrades'), GRADEBOOK_ACTION_ERROR), ...unplaced].join(' '));
  }

  protected saveDraft(): void {
    const offeringID = this.offeringID();
    if (offeringID === null || this.locked() || this.invalid() > 0 || this.busy()) return;
    const token = this.bookToken;
    this.busy.set(true);
    this.message.set('');
    this.actionError.set('');
    this.fieldErrors.set(new Map());
    const body = this.body();
    this.service.saveGradebook(offeringID, body).subscribe({
      next: (book) => {
        this.busy.set(false);
        if (token !== this.bookToken) return;
        this.showBook(book);
        this.message.set(GRADEBOOK_MESSAGES.draftSaved);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        if (token === this.bookToken) this.showSaveError(error, body.marks.map((row) => row.enrollmentID));
      },
    });
  }

  protected openSubmit(): void {
    if (this.locked()) return;
    this.dialogOpen.set(true);
  }

  protected closeDialog(): void {
    this.dialogOpen.set(false);
  }

  protected showMissing(): void {
    this.dialogOpen.set(false);
    this.query.set('');
    this.groupFilter.set('all');
    this.onlyMissing.set(true);
    this.typingRows.set(new Set());
  }

  protected confirmSubmit(): void {
    const offeringID = this.offeringID();
    this.dialogOpen.set(false);
    if (offeringID === null || this.busy()) return;
    const token = this.bookToken;
    let saved: Gradebook | null = null;
    this.busy.set(true);
    this.message.set('');
    this.actionError.set('');
    this.fieldErrors.set(new Map());
    const body = this.body();
    this.service
      .saveGradebook(offeringID, body)
      .pipe(
        switchMap((book) => {
          saved = book;
          return this.service.submitGradebook(offeringID);
        }),
      )
      .subscribe({
        next: (result) => {
          this.busy.set(false);
          if (token !== this.bookToken || !saved) return;
          this.showBook({ ...saved, status: result.status, returnReason: null });
          this.message.set(GRADEBOOK_MESSAGES.submitted);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          if (token !== this.bookToken) return;
          if (saved) {
            this.showBook(saved);
            this.actionError.set(actionMessage(withPermissionSentence(error, 'instructor.submitGrades'), GRADEBOOK_ACTION_ERROR));
          } else {
            this.showSaveError(error, body.marks.map((row) => row.enrollmentID));
          }
        },
      });
  }

  protected stepClass(index: number): string {
    const current = this.stepIndex();
    return index < current ? 'done' : index === current ? 'current' : '';
  }

  protected inputValue(value: number | null): string {
    return value === null ? '' : String(value);
  }
}
