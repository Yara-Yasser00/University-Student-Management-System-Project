import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCalendarDays, LucidePrinter } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { isApiError } from '../../../core/api/api-error';
import { CLOCK } from '../../../core/clock';
import { TermService } from '../../../core/term/term.service';
import { CurrentTerm, ScheduleView, termLabel } from '../../../models';
import { DocumentHeader } from '../../../shared/document-header/document-header';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { TIMETABLE_DAYS, Timetable } from '../../../shared/timetable/timetable';
import { EMPTY_VALUE, departmentLabel, documentYearLine, printDateTime } from '../student-format';
import { acceptedOn, meetingsToEvents, scheduleRows } from './schedule-format';
import { StudentScheduleService } from './student-schedule.service';

export const SCHEDULE_LOAD_ERROR = 'Cannot load your schedule. Try again in a moment.';
export const NO_COURSES = 'No courses are registered.';

export type ScheduleViewMode = 'Grid View' | 'List View';

@Component({
  selector: 'app-student-schedule-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, Timetable, EmptyState, DocumentHeader, LucidePrinter, LucideAlertTriangle],
  templateUrl: './student-schedule.page.html',
  styles: ':host { display: contents; }',
})
export class StudentSchedulePage {
  private readonly service = inject(StudentScheduleService);
  private readonly terms = inject(TermService);
  private readonly now = inject(CLOCK);

  protected readonly data = signal<ScheduleView | null>(null);
  protected readonly term = signal<CurrentTerm | null>(null);
  protected readonly loadError = signal('');
  protected readonly mode = signal<ScheduleViewMode>('Grid View');

  protected readonly modes: readonly ScheduleViewMode[] = ['Grid View', 'List View'];
  protected readonly days = TIMETABLE_DAYS;
  protected readonly calendarIcon = LucideCalendarDays;
  protected readonly noCoursesText = NO_COURSES;
  protected readonly printTime = printDateTime(this.now());

  protected readonly view = computed(() => {
    const data = this.data();
    const term = this.term();
    if (!data || !term) return null;
    const events = meetingsToEvents(data.meetings);
    return {
      eyebrow: `${termLabel(term)}`,
      info: [
        ['Academic Advisor', data.advisor?.name ?? EMPTY_VALUE],
        ['Advisor Email', data.advisor?.email ?? EMPTY_VALUE],
        ['Student Name', data.student.nameEn],
        ['Student ID', data.student.loginID],
        ['Department', departmentLabel(data.student.departmentName)],
        ['Level', data.student.level],
      ] as [string, string][],
      yearLine: documentYearLine(term),
      events,
      rows: scheduleRows(events).map((row) => ({ ...row, time: `${row.event.start}–${row.event.end}` })),
      hasDepartment: data.student.departmentName !== null,
      acceptedOn: data.registrationSavedAt ? `Registration accepted on: ${acceptedOn(data.registrationSavedAt)}` : null,
      empty: data.meetings.length === 0,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    forkJoin({ term: this.terms.current(), data: this.service.get() }).subscribe({
      next: ({ term, data }) => {
        this.term.set(term);
        this.data.set(data);
      },
      error: (error: unknown) => this.loadError.set(isApiError(error) && error.status === 403 ? error.message : SCHEDULE_LOAD_ERROR),
    });
  }

  protected modeTestId(mode: ScheduleViewMode): string {
    return `button-schedule-${mode.toLowerCase().replace(' ', '-')}`;
  }

  protected print(): void {
    window.print();
  }
}
