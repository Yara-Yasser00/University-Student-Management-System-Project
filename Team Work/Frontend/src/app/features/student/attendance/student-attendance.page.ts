import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideArrowRight, LucideClipboardCheck, LucidePrinter } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { isApiError } from '../../../core/api/api-error';
import { TermService } from '../../../core/term/term.service';
import { AttendanceCourse, AttendanceView, CurrentTerm, termLabel } from '../../../models';
import { DeprivedTag } from '../../../shared/deprived-tag/deprived-tag';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { EMPTY_VALUE, departmentLabel } from '../student-format';
import { countText } from '../../../shared/format/portal-format';
import { NO_STATUS_RING_COLOR, activityTab, attendanceTone, combinedLabel, ringBackground, sessionDate, sessionLabel, sessionStatusClass, totalSessionsHint } from './attendance-format';
import { StudentAttendanceService } from './student-attendance.service';
import { timeRange } from '../schedule/schedule-format';

export const ATTENDANCE_LOAD_ERROR = 'Cannot load your attendance. Try again in a moment.';
export const NO_COURSES_HEADING = 'No registered courses';
export const NO_COURSES_DETAIL = 'Attendance appears after you register courses.';
export const NO_SESSIONS_TEXT = 'No sessions recorded yet.';

@Component({
  selector: 'app-student-attendance-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, EmptyState, DeprivedTag, LucidePrinter, LucideArrowRight, LucideAlertTriangle],
  templateUrl: './student-attendance.page.html',
  styles: ':host { display: contents; }',
})
export class StudentAttendancePage {
  private readonly service = inject(StudentAttendanceService);
  private readonly terms = inject(TermService);

  protected readonly data = signal<AttendanceView | null>(null);
  protected readonly term = signal<CurrentTerm | null>(null);
  protected readonly loadError = signal('');
  protected readonly selectedID = signal<number | null>(null);
  protected readonly tab = signal<'Lecture' | 'Activity'>('Lecture');

  protected readonly emptyIcon = LucideClipboardCheck;
  protected readonly noCoursesHeading = NO_COURSES_HEADING;
  protected readonly noCoursesDetail = NO_COURSES_DETAIL;
  protected readonly noSessionsText = NO_SESSIONS_TEXT;

  protected readonly view = computed(() => {
    const data = this.data();
    const term = this.term();
    if (!data || !term) return null;
    return {
      term: termLabel(term),
      listEyebrow: `${termLabel(term)}`,
      info: [
        ['Student Name', data.student.nameEn],
        ['Student ID', data.student.loginID],
        ['Department', departmentLabel(data.student.departmentName)],
        ['Level', data.student.level],
        ['Academic Advisor', data.advisor?.name ?? EMPTY_VALUE],
      ] as [string, string][],
      cards: data.courses.map((course) => {
        const tone = attendanceTone(course.status);
        return { course, tone, credits: countText(course.creditHours, 'credit hour'), ring: ringBackground(course.percent, tone?.color ?? NO_STATUS_RING_COLOR), testCode: course.courseCode.replace(' ', '-') };
      }),
    };
  });

  protected readonly details = computed(() => {
    const course = this.data()?.courses.find((item) => item.offeringID === this.selectedID());
    return course ? this.detailsOf(course) : null;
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
      error: (error: unknown) => this.loadError.set(isApiError(error) && error.status === 403 ? (permissionSentence(error, 'student.viewAttendance') ?? error.message) : ATTENDANCE_LOAD_ERROR),
    });
  }

  protected open(course: AttendanceCourse): void {
    this.tab.set('Lecture');
    this.selectedID.set(course.offeringID);
  }

  protected back(): void {
    this.selectedID.set(null);
  }

  protected print(): void {
    window.print();
  }

  private detailsOf(course: AttendanceCourse) {
    const tone = attendanceTone(course.status);
    const activity = activityTab(course.activityType);
    const tab = this.tab() === 'Activity' && activity ? activity : 'Lecture';
    return {
      course,
      tone,
      combined: combinedLabel(tone, course.percent),
      ring: ringBackground(course.percent, tone?.color ?? NO_STATUS_RING_COLOR),
      summary: [
        { label: 'Attended', value: course.present, className: 'stat-present', hint: 'On time', testId: 'card-attendance-attended' },
        { label: 'Late', value: course.late, className: 'stat-late', hint: 'Counted as attended', testId: 'card-attendance-late' },
        { label: 'Absent', value: course.absent, className: 'stat-absent', hint: 'Missed sessions', testId: 'card-attendance-absent' },
        { label: 'Total Sessions', value: course.total, className: 'stat-total', hint: totalSessionsHint(course.activityType), testId: 'card-attendance-total-sessions' },
      ],
      activity,
      selectedType: tab,
      noSessions: course.total === 0,
      rows: course.sessions
        .filter((session) => session.sessionType === tab)
        .map((session) => ({
          session: sessionLabel(session.sessionNumber),
          date: sessionDate(session.sessionDate),
          time: timeRange(session.startTime, session.endTime),
          status: session.status,
          className: sessionStatusClass(session.status),
        })),
    };
  }
}
