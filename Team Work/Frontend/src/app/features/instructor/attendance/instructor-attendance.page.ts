import { refusedPermission, withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideBookOpen, LucideCalendarDays, LucideCheckCircle2, LucideClipboardCheck, LucideLockKeyhole, LucideSave, LucideUsers } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/auth/permissions.service';
import {
  AttendanceCourseOption,
  AttendanceStatus,
  ClassSession,
  GroupType,
  InstructorAttendanceCourses,
  SessionRoster,
  SessionState,
  termLabel,
} from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatCard, StatCardTone } from '../../../shared/stat-card/stat-card';
import { actionMessage, formatSlot, sessionLabel, studentGroup } from '../courses/teaching-format';
import { InstructorService } from '../instructor.service';

export const ATTENDANCE_LOAD_ERROR = 'Cannot load attendance. Try again in a moment.';
export const ATTENDANCE_SAVE_ERROR = 'Cannot save attendance. Try again in a moment.';
export const NO_ATTENDANCE_COURSES_TEXT = 'You have no courses this term.';
export const NO_SESSIONS_TEXT = 'There are no sessions for this class yet.';
export const NO_STUDENTS_TEXT = 'No students are registered in this class.';

export const ATTENDANCE_NOTICES = {
  completedEditable: 'This session has ended. Editing completed attendance is allowed by the University Admin.',
  recordOff: 'Recording attendance is turned off by the University Admin.',
} as const;

export const MARK_OPTIONS: readonly AttendanceStatus[] = [AttendanceStatus.Present, AttendanceStatus.Late, AttendanceStatus.Absent];

const PILL_CLASS: Record<AttendanceStatus, string> = { Present: 'status-active', Late: 'status-warn', Absent: 'status-danger' };

type SessionKind = 'Lecture' | GroupType;

@Component({
  selector: 'app-instructor-attendance-page',
  imports: [PageHeading, PageHeadingAction, PersonCell, StatCard, EmptyState, LucideAlertTriangle, LucideCheckCircle2, LucideClipboardCheck, LucideLockKeyhole, LucideSave],
  templateUrl: './instructor-attendance.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorAttendancePage {
  private readonly service = inject(InstructorService);
  private readonly permissions = inject(PermissionsService);

  protected readonly bookIcon = LucideBookOpen;
  protected readonly calendarIcon = LucideCalendarDays;
  protected readonly usersIcon = LucideUsers;
  protected readonly markOptions = MARK_OPTIONS;
  protected readonly notices = ATTENDANCE_NOTICES;
  protected readonly texts = { noCourses: NO_ATTENDANCE_COURSES_TEXT, noSessions: NO_SESSIONS_TEXT, noStudents: NO_STUDENTS_TEXT };

  protected readonly data = signal<InstructorAttendanceCourses | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);

  protected readonly offeringID = signal<number | null>(null);
  protected readonly kind = signal<SessionKind>('Lecture');
  protected readonly groupNumber = signal(1);

  protected readonly sessions = signal<ClassSession[] | null>(null);
  protected readonly sessionID = signal<number | null>(null);
  protected readonly roster = signal<SessionRoster | null>(null);
  protected readonly panelError = signal('');

  protected readonly marks = signal<ReadonlyMap<number, AttendanceStatus>>(new Map());
  protected readonly saved = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveError = signal('');

  private sessionsToken = 0;
  private rosterToken = 0;

  protected readonly course = computed<AttendanceCourseOption | null>(() => this.data()?.courses.find((item) => item.offeringID === this.offeringID()) ?? null);

  protected readonly kinds = computed<SessionKind[]>(() => {
    const course = this.course();
    return course?.groupType && course.groups.length ? ['Lecture', course.groupType] : ['Lecture'];
  });

  protected readonly slot = computed(() => {
    const course = this.course();
    if (!course) return null;
    if (this.kind() === 'Lecture') return { name: 'Lecture', text: `${formatSlot(course.lecture)} · ${course.lecture.roomCode}` };
    const group = course.groups.find((item) => item.groupNumber === this.groupNumber()) ?? course.groups[0];
    return { name: `${course.groupType} ${group.groupNumber}`, text: `${formatSlot(group)} · ${group.roomCode}` };
  });

  protected readonly groupOptions = computed(() => {
    const course = this.course();
    if (!course?.groupType) return [];
    return course.groups.map((group) => ({ value: group.groupNumber, text: `${course.groupType} ${group.groupNumber} · ${formatSlot(group)} · ${group.roomCode}` }));
  });

  protected readonly sessionRows = computed(() =>
    (this.sessions() ?? []).map((session) => ({ ...session, label: sessionLabel(session.date), name: `${this.kind()} ${session.sessionNumber}`, stateClass: `session-${session.state.toLowerCase()}` })),
  );

  protected readonly session = computed(() => this.sessionRows().find((item) => item.sessionID === this.sessionID()) ?? null);

  protected readonly canRecord = computed(() => this.permissions.can('instructor.recordAttendance'));
  private readonly canEditCompleted = computed(() => this.permissions.can('instructor.editCompletedAttendance'));

  protected readonly editable = computed(() => {
    const state = this.session()?.state;
    return this.canRecord() && (state === SessionState.Current || (state === SessionState.Completed && this.canEditCompleted()));
  });

  protected readonly rows = computed(() => {
    const roster = this.roster();
    const course = this.course();
    if (!roster || !course) return [];
    const marks = this.marks();
    return roster.students.map((student) => {
      const status = marks.get(student.enrollmentID) ?? student.status;
      return { ...student, status, group: studentGroup(course.groupType, student.groupNumber), pill: status ? PILL_CLASS[status] : '' };
    });
  });

  protected readonly counts = computed(() => {
    const counts: Record<AttendanceStatus, number> = { Present: 0, Late: 0, Absent: 0 };
    const rows = this.rows();
    for (const row of rows) if (row.status) counts[row.status] += 1;
    return { ...counts, notMarked: rows.length - counts.Present - counts.Late - counts.Absent, total: rows.length };
  });

  protected readonly cards = computed(() => {
    const counts = this.counts();
    const card = (label: string, value: number, hint: string, tone: StatCardTone) => ({ label, value, hint, tone });
    return [
      card('Present', counts.Present, 'On time', 'present'),
      card('Late', counts.Late, 'Counted as attended', 'late'),
      card('Absent', counts.Absent, 'Missed session', 'absent'),
      card('Not marked', counts.notMarked, `of ${counts.total} students`, 'muted'),
    ];
  });

  protected readonly canSave = computed(() => this.editable() && !!this.roster() && this.counts().total > 0 && this.counts().notMarked === 0 && !this.saving());

  protected readonly heading = computed(() => {
    const data = this.data();
    if (!data) return null;
    const course = this.course();
    return { eyebrow: course ? `${termLabel(data.term)} · ${course.courseCode}` : termLabel(data.term) };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.attendanceCourses().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
        const first = data.courses[0];
        if (first) this.selectCourse(first.offeringID);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(isApiError(error) && error.status === 403 && error.message ? error.message : ATTENDANCE_LOAD_ERROR);
      },
    });
  }

  protected courseChange(event: Event): void {
    this.selectCourse(Number((event.target as HTMLSelectElement).value));
  }

  private selectCourse(offeringID: number): void {
    this.offeringID.set(offeringID);
    this.kind.set('Lecture');
    this.groupNumber.set(this.course()?.groups[0]?.groupNumber ?? 1);
    this.loadSessions();
  }

  protected selectKind(kind: SessionKind): void {
    if (kind === this.kind()) return;
    this.kind.set(kind);
    this.loadSessions();
  }

  protected groupChange(event: Event): void {
    this.groupNumber.set(Number((event.target as HTMLSelectElement).value));
    this.loadSessions();
  }

  protected loadSessions(): void {
    const course = this.course();
    if (!course) return;
    const group = this.kind() === 'Lecture' ? null : (course.groups.find((item) => item.groupNumber === this.groupNumber()) ?? course.groups[0]);
    const token = ++this.sessionsToken;
    this.rosterToken++;
    this.sessions.set(null);
    this.sessionID.set(null);
    this.resetRoster();
    this.panelError.set('');
    this.service.sessions(course.offeringID, group?.groupID ?? null).subscribe({
      next: ({ sessions }) => {
        if (token !== this.sessionsToken) return;
        this.sessions.set(sessions);
        const pick = sessions.find((item) => item.state === SessionState.Current) ?? sessions[0];
        if (pick) this.selectSession(pick.sessionID);
      },
      error: (error: unknown) => {
        if (token !== this.sessionsToken) return;
        this.sessions.set([]);
        this.panelError.set(actionMessage(error, ATTENDANCE_LOAD_ERROR));
      },
    });
  }

  protected selectSession(sessionID: number): void {
    this.sessionID.set(sessionID);
    this.loadRoster();
  }

  protected loadRoster(): void {
    const sessionID = this.sessionID();
    if (sessionID === null) return;
    const token = ++this.rosterToken;
    this.resetRoster();
    this.panelError.set('');
    this.service.sessionRoster(sessionID).subscribe({
      next: (roster) => {
        if (token === this.rosterToken) this.roster.set(roster);
      },
      error: (error: unknown) => {
        if (token === this.rosterToken) this.panelError.set(actionMessage(error, ATTENDANCE_LOAD_ERROR));
      },
    });
  }

  protected retryPanel(): void {
    if (this.sessionID() === null) this.loadSessions();
    else this.loadRoster();
  }

  private resetRoster(): void {
    this.roster.set(null);
    this.marks.set(new Map());
    this.saved.set(false);
    this.saveError.set('');
  }

  protected mark(enrollmentID: number, status: AttendanceStatus): void {
    const next = new Map(this.marks());
    next.set(enrollmentID, status);
    this.marks.set(next);
    this.saved.set(false);
    this.saveError.set('');
  }

  protected markAllPresent(): void {
    this.marks.set(new Map((this.roster()?.students ?? []).map((student) => [student.enrollmentID, AttendanceStatus.Present])));
    this.saved.set(false);
    this.saveError.set('');
  }

  protected save(): void {
    const sessionID = this.sessionID();
    if (sessionID === null || !this.canSave()) return;
    const records = this.rows().map((row) => ({ enrollmentID: row.enrollmentID, status: row.status! }));
    const key = this.session()?.state === SessionState.Completed
      ? refusedPermission(['instructor.recordAttendance', 'instructor.editCompletedAttendance'], (item) => this.permissions.can(item))
      : 'instructor.recordAttendance';
    const token = this.rosterToken;
    this.saving.set(true);
    this.saveError.set('');
    this.service.saveAttendance(sessionID, { records }).subscribe({
      next: (roster) => {
        this.saving.set(false);
        if (token !== this.rosterToken) return;
        this.roster.set(roster);
        this.marks.set(new Map());
        this.saved.set(true);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (token !== this.rosterToken) return;
        const recordsError = isApiError(error) && error.status === 400 ? error.fieldErrors?.['records'] : undefined;
        this.saveError.set(recordsError ?? actionMessage(withPermissionSentence(error, key), ATTENDANCE_SAVE_ERROR));
      },
    });
  }

  protected markTestId(status: AttendanceStatus, loginID: string): string {
    return `button-mark-${status.toLowerCase()}-${loginID}`;
  }

  protected kindTestId(kind: SessionKind): string {
    return `button-session-${kind.toLowerCase()}`;
  }
}
