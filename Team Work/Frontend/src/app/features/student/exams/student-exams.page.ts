import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideClock3, LucidePrinter } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { isApiError } from '../../../core/api/api-error';
import { CLOCK } from '../../../core/clock';
import { TermService } from '../../../core/term/term.service';
import { CurrentTerm, ExamType, StudentExams, termLabel } from '../../../models';
import { DocumentHeader } from '../../../shared/document-header/document-header';
import { DeprivedTag } from '../../../shared/deprived-tag/deprived-tag';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { timeRange } from '../schedule/schedule-format';
import { StudentService } from '../student.service';
import { documentYearLine, examDate, examDateBox, printDateTime } from '../student-format';
import { UNASSIGNED_SEAT_TEXT, examMeta, examsOfType, nextExam, nextExamLabel } from './exams-format';

export const EXAMS_LOAD_ERROR = 'Cannot load your exam schedule. Try again in a moment.';
export const NO_EXAMS_HEADING = 'No exams published yet';
export function noExamsDetail(type: ExamType): string {
  return `The ${type} exam timetable will appear here after it is published.`;
}

@Component({
  selector: 'app-student-exams-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, EmptyState, DeprivedTag, DocumentHeader, LucidePrinter, LucideAlertTriangle],
  templateUrl: './student-exams.page.html',
  styles: ':host { display: contents; }',
})
export class StudentExamsPage {
  private readonly service = inject(StudentService);
  private readonly terms = inject(TermService);
  private readonly now = inject(CLOCK);

  protected readonly data = signal<StudentExams | null>(null);
  protected readonly term = signal<CurrentTerm | null>(null);
  protected readonly loadError = signal('');
  protected readonly tab = signal<ExamType>('Midterm');

  protected readonly tabs: readonly ExamType[] = ['Midterm', 'Final'];
  protected readonly clockIcon = LucideClock3;
  protected readonly unassignedSeat = UNASSIGNED_SEAT_TEXT;
  protected readonly noExamsHeading = NO_EXAMS_HEADING;
  protected readonly printTime = printDateTime(this.now());

  protected readonly view = computed(() => {
    const data = this.data();
    const term = this.term();
    if (!data || !term) return null;
    const tab = this.tab();
    const rows = examsOfType(data.exams, tab).map((exam) => ({ ...exam, date: examDate(exam.examDate), time: timeRange(exam.startTime, exam.endTime) }));
    const next = nextExam(rows);
    return {
      eyebrow: `${termLabel(term)}`,
      info: [
        ['Student Name', data.student.nameEn],
        ['Student ID', data.student.loginID],
        ['Term', `${term.termName} Term`],
        ['Academic Year', term.academicYear],
      ] as [string, string][],
      yearLine: documentYearLine(term),
      rows,
      next: next
        ? {
            ...next,
            box: examDateBox(next.examDate),
            line: `${examDate(next.examDate)} · ${timeRange(next.startTime, next.endTime)} · ${next.roomCode}`,
            meta: examMeta(next),
            label: nextExamLabel(next),
          }
        : null,
      emptyDetail: noExamsDetail(tab),
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    forkJoin({ term: this.terms.current(), data: this.service.getStudentExams() }).subscribe({
      next: ({ term, data }) => {
        this.term.set(term);
        this.data.set(data);
      },
      error: (error: unknown) => this.loadError.set(isApiError(error) && error.status === 403 ? (permissionSentence(error, 'student.viewExams') ?? error.message) : EXAMS_LOAD_ERROR),
    });
  }

  protected print(): void {
    window.print();
  }
}
