import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { AttendanceStatus, ClassSession, InstructorAttendanceCourses, PermissionKey, SaveAttendanceRequest, SessionRoster, SessionState } from '../../../models';
import { InstructorService } from '../instructor.service';
import { ATTENDANCE_LOAD_ERROR, ATTENDANCE_NOTICES, InstructorAttendancePage, NO_ATTENDANCE_COURSES_TEXT, NO_STUDENTS_TEXT } from './instructor-attendance.page';

const TERM = { academicYear: '2026/2027', termName: 'First' as const };

function coursesSample(): InstructorAttendanceCourses {
  return {
    term: TERM,
    courses: [
      {
        offeringID: 301, courseCode: 'IS 301', courseName: 'Database Systems', level: 'Junior',
        lecture: { day: 'Sun', startTime: '09:00:00', endTime: '12:00:00', roomCode: 'CS-204' },
        groupType: 'Section',
        groups: [
          { groupID: 3011, groupNumber: 1, day: 'Tue', startTime: '13:00:00', endTime: '15:00:00', roomCode: 'CS-220' },
          { groupID: 3012, groupNumber: 2, day: 'Thu', startTime: '13:00:00', endTime: '15:00:00', roomCode: 'CS-221' },
        ],
      },
      {
        offeringID: 315, courseCode: 'CS 315', courseName: 'Operating Systems', level: 'Junior',
        lecture: { day: 'Mon', startTime: '09:00:00', endTime: '12:00:00', roomCode: 'CS-118' },
        groupType: 'Lab',
        groups: [{ groupID: 3151, groupNumber: 1, day: 'Tue', startTime: '13:00:00', endTime: '15:00:00', roomCode: 'CS-Lab 2' }],
      },
      {
        offeringID: 900, courseCode: 'GE 100', courseName: 'Seminar', level: 'Senior',
        lecture: { day: 'Wed', startTime: '10:00:00', endTime: '11:00:00', roomCode: 'A-1' },
        groupType: null,
        groups: [],
      },
    ],
  };
}

function sessionsFor(offeringID: number, groupID: number | null): ClassSession[] {
  const group = groupID === null ? 0 : groupID % 10;
  const states: SessionState[] = ['Completed', 'Completed', 'Current', 'Upcoming'];
  const dates = ['2026-11-15', '2026-11-22', '2026-11-29', '2026-12-06'];
  return states.map((state, index) => ({ sessionID: offeringID * 100 + group * 10 + index + 1, sessionNumber: index + 1, date: dates[index], state }));
}

const STUDENTS = [
  { enrollmentID: 1, studentID: 11, loginID: 'ST-1', nameEn: 'Ahmed Tarek', groupNumber: 1 },
  { enrollmentID: 2, studentID: 12, loginID: 'ST-2', nameEn: 'Farida Amr', groupNumber: 2 },
  { enrollmentID: 3, studentID: 13, loginID: 'ST-3', nameEn: 'Habiba Sherif', groupNumber: 1 },
];

function rosterFor(sessionID: number): SessionRoster {
  const offeringID = Math.floor(sessionID / 100);
  const group = Math.floor((sessionID % 100) / 10);
  const sessionNumber = sessionID % 10;
  const state = sessionsFor(offeringID, null)[sessionNumber - 1].state;
  const pool = offeringID === 900 ? STUDENTS.map((student) => ({ ...student, groupNumber: null })) : STUDENTS;
  const students = (group === 0 ? pool : pool.filter((student) => student.groupNumber === group)).map((student, index) => ({
    ...student,
    status: state === 'Completed' ? ((['Present', 'Late', 'Absent'] as AttendanceStatus[])[index % 3]) : null,
  }));
  return {
    session: { sessionID, sessionNumber, date: sessionsFor(offeringID, null)[sessionNumber - 1].date, state, activityType: group === 0 ? 'Lecture' : offeringID === 315 ? 'Lab' : 'Section', groupNumber: group === 0 ? null : group },
    students,
  };
}

interface Options {
  courses?: InstructorAttendanceCourses | { status: number; code: string; message: string };
  permissions?: Partial<Record<PermissionKey, boolean>>;
  save?: (sessionID: number, body: SaveAttendanceRequest) => Observable<SessionRoster>;
  emptyRoster?: boolean;
}

describe('InstructorAttendancePage', () => {
  let saves: { sessionID: number; body: SaveAttendanceRequest }[];
  let sessionCalls: [number, number | null][];

  function render(options: Options = {}) {
    saves = [];
    sessionCalls = [];
    const permissions: Partial<Record<PermissionKey, boolean>> = { 'instructor.recordAttendance': true, 'instructor.editCompletedAttendance': false, ...options.permissions };
    TestBed.configureTestingModule({
      providers: [
        { provide: PermissionsService, useValue: { can: (key: PermissionKey) => permissions[key] === true } },
        {
          provide: InstructorService,
          useValue: {
            attendanceCourses: () => {
              const answer = options.courses ?? coursesSample();
              return 'courses' in answer ? of(answer) : throwError(() => answer);
            },
            sessions: (offeringID: number, groupID: number | null) => {
              sessionCalls.push([offeringID, groupID]);
              return of({ sessions: sessionsFor(offeringID, groupID) });
            },
            sessionRoster: (sessionID: number) => of(options.emptyRoster ? { ...rosterFor(sessionID), students: [] } : rosterFor(sessionID)),
            saveAttendance: (sessionID: number, body: SaveAttendanceRequest) => {
              saves.push({ sessionID, body });
              if (options.save) return options.save(sessionID, body);
              const roster = rosterFor(sessionID);
              const byID = new Map(body.records.map((record) => [record.enrollmentID, record.status]));
              return of({ ...roster, students: roster.students.map((student) => ({ ...student, status: byID.get(student.enrollmentID) ?? null })) });
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorAttendancePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    const click = (testId: string) => {
      id(testId)!.click();
      fixture.detectChanges();
    };
    const select = (testId: string, value: string) => {
      const field = id<HTMLSelectElement>(testId)!;
      field.value = value;
      field.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const counts = () => [...element.querySelectorAll('.ins-attendance-counts .attendance-stat')].map((card) => text(card));
    const saveButton = () => id<HTMLButtonElement>('button-save-attendance')!;
    return { fixture, element, id, text, click, select, counts, saveButton };
  }

  it('shows the prototype heading, the course options and the lecture slot; the Current session is selected', () => {
    const { element, id, text } = render();
    expect(text(element.querySelector('.page-header .eyebrow'))).toBe('2026/2027 · First Term · IS 301');
    expect(text(element.querySelector('.page-header h1'))).toBe('Attendance');
    expect(text(element.querySelector('.page-description'))).toBe('Record attendance for lectures, sections and labs. Completed sessions are read-only; upcoming sessions open on their date.');
    expect([...id<HTMLSelectElement>('select-attendance-course')!.options].map((option) => option.textContent)).toEqual([
      'IS 301 · Database Systems (Junior)', 'CS 315 · Operating Systems (Junior)', 'GE 100 · Seminar (Senior)',
    ]);
    expect(text(id('text-attendance-slot'))).toBe('LectureSun 09:00–12:00 · CS-204');
    expect(sessionCalls).toEqual([[301, null]]);
    expect([...element.querySelectorAll('.ins-session')].map((button) => [text(button), button.className.includes('active')])).toEqual([
      ['Lecture 1Sun 15 NovCompleted', false],
      ['Lecture 2Sun 22 NovCompleted', false],
      ['Lecture 3Sun 29 NovCurrent', true],
      ['Lecture 4Sun 06 DecUpcoming', false],
    ]);
    expect(id('button-session-3')!.className).toContain('session-current');
    expect(text(id('text-session-eyebrow'))).toBe('Lecture 3 · Sun 29 Nov');
    expect(text(element.querySelector('.ins-attendance-main h2'))).toBe('Database Systems');
  });

  it('Current session, Record on: editable, all Not marked, Save disabled, the not-marked notice', () => {
    const { id, text, counts, saveButton } = render();
    expect(id('button-mark-all-present')).not.toBeNull();
    expect(counts()).toEqual(['Present0On time', 'Late0Counted as attended', 'Absent0Missed session', 'Not marked3of 3 students']);
    expect(saveButton().disabled).toBe(true);
    expect(text(saveButton())).toBe('Save attendance');
    expect(text(id('notice-not-marked'))).toBe('Mark every student before saving. 3 still not marked.');
    const group = id('button-mark-present-ST-1')!.closest('[role="radiogroup"]')!;
    expect(group.getAttribute('aria-label')).toBe('Attendance for Ahmed Tarek');
    expect([...group.querySelectorAll('[role="radio"]')].map((button) => text(button))).toEqual(['Present', 'Late', 'Absent']);
  });

  it('counts the choices live; Save is enabled only when every student is marked', () => {
    const { id, click, counts, saveButton } = render();
    click('button-mark-present-ST-1');
    click('button-mark-late-ST-2');
    expect(counts()).toEqual(['Present1On time', 'Late1Counted as attended', 'Absent0Missed session', 'Not marked1of 3 students']);
    expect(id('button-mark-late-ST-2')!.className).toContain('selected');
    expect(id('button-mark-late-ST-2')!.getAttribute('aria-checked')).toBe('true');
    expect(saveButton().disabled).toBe(true);
    click('button-mark-absent-ST-3');
    expect(counts()[3]).toBe('Not marked0of 3 students');
    expect(id('notice-not-marked')).toBeNull();
    expect(saveButton().disabled).toBe(false);
  });

  it('Mark all present, then Save: PUT of the full roster, then "Attendance saved" until something changes', () => {
    const { id, text, click, counts, saveButton } = render();
    click('button-mark-all-present');
    expect(counts()[0]).toBe('Present3On time');
    click('button-save-attendance');
    expect(saves).toEqual([{ sessionID: 30103, body: { records: [{ enrollmentID: 1, status: 'Present' }, { enrollmentID: 2, status: 'Present' }, { enrollmentID: 3, status: 'Present' }] } }]);
    expect(text(saveButton())).toBe('Attendance saved');
    expect(id('button-mark-present-ST-1')!.className).toContain('selected');
    click('button-mark-absent-ST-1');
    expect(text(saveButton())).toBe('Save attendance');
  });

  it('a failed save shows the API message in a warning notice and keeps the choices', () => {
    const { id, text, click, saveButton } = render({ save: () => throwError(() => ({ status: 409, code: 'session_not_open', message: 'This session opens on its date.' })) });
    click('button-mark-all-present');
    click('button-save-attendance');
    expect(text(id('text-attendance-save-error'))).toBe('This session opens on its date.');
    expect(id('text-attendance-save-error')!.className).toContain('notice-warn');
    expect(id('button-mark-present-ST-2')!.className).toContain('selected');
    expect(text(saveButton())).toBe('Save attendance');
  });

  it('F3.5: a 403 permission_disabled shows the Record attendance sentence; a validation_error under records is the shared notice', () => {
    let answer: unknown = { status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' };
    const { id, text, click } = render({ save: () => throwError(() => answer) });
    click('button-mark-all-present');
    click('button-save-attendance');
    expect(text(id('text-attendance-save-error'))).toBe('Recording attendance is turned off by the University Admin.');
    answer = { status: 400, code: 'validation_error', message: 'Check the records.', fieldErrors: { records: 'Mark every student before saving.' } };
    click('button-save-attendance');
    expect(text(id('text-attendance-save-error'))).toBe('Mark every student before saving.');
  });

  it('Completed session without Edit completed: read only, the "Read only" pill and the recorded pills', () => {
    const { id, text, click, element, saveButton } = render();
    click('button-session-1');
    expect(text(id('text-session-lock'))).toBe('Read only');
    expect(id('text-session-lock')!.className).toContain('status-neutral');
    expect(id('button-mark-all-present')).toBeNull();
    expect(element.querySelector('[role="radiogroup"]')).toBeNull();
    expect([...element.querySelectorAll('tbody .status-pill')].map((pill) => [pill.textContent, ['status-active', 'status-warn', 'status-danger'].find((tone) => pill.classList.contains(tone))])).toEqual([
      ['Present', 'status-active'], ['Late', 'status-warn'], ['Absent', 'status-danger'],
    ]);
    expect(id('notice-completed-editable')).toBeNull();
    expect(saveButton().disabled).toBe(true);
  });

  it('Upcoming session: "Opens on session date" and "Not recorded"', () => {
    const { id, text, click } = render();
    click('button-session-4');
    expect(text(id('text-session-lock'))).toBe('Opens on session date');
    expect(id('text-session-lock')!.className).toContain('status-warn');
    expect(text(id('text-status-ST-1'))).toBe('Not recorded');
  });

  it('Edit completed on (INS-0096): a Completed session is editable and shows the "session has ended" notice', () => {
    const { id, text, click } = render({ permissions: { 'instructor.editCompletedAttendance': true } });
    click('button-session-2');
    expect(id('button-mark-all-present')).not.toBeNull();
    expect(text(id('notice-completed-editable'))).toBe(ATTENDANCE_NOTICES.completedEditable);
    expect(id('button-mark-present-ST-1')!.className).toContain('selected');
  });

  it('Record off (INS-0095): the Current session is read only with the "turned off" notice', () => {
    const { id, text, click, element } = render({ permissions: { 'instructor.recordAttendance': false, 'instructor.editCompletedAttendance': true } });
    expect(text(id('notice-record-off'))).toBe(ATTENDANCE_NOTICES.recordOff);
    expect(text(id('text-session-lock'))).toBe('Read only');
    expect(element.querySelector('[role="radiogroup"]')).toBeNull();
    expect(id('notice-not-marked')).toBeNull();
    click('button-session-1');
    expect(id('notice-record-off')).toBeNull();
    expect(id('button-mark-all-present')).toBeNull();
  });

  it('a refused save of a Completed session shows the Edit completed attendance sentence (Yara, 4 Dec 2026)', () => {
    const { id, text, click } = render({ permissions: { 'instructor.editCompletedAttendance': true }, save: () => throwError(() => ({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' })) });
    click('button-session-1');
    click('button-mark-all-present');
    click('button-save-attendance');
    expect(text(id('text-attendance-save-error'))).toBe('Editing completed attendance is turned off by the University Admin.');
  });

  it('unsaved choices are dropped when the session changes', () => {
    const { id, click, counts } = render({ permissions: { 'instructor.editCompletedAttendance': true } });
    click('button-mark-all-present');
    click('button-session-2');
    click('button-session-3');
    expect(counts()[3]).toBe('Not marked3of 3 students');
    expect(id('button-mark-present-ST-1')!.className).not.toContain('selected');
  });

  it('the type switch and the group select load that group: sessions, slot, roster (only that group)', () => {
    const { element, id, text, click, select } = render();
    expect([...element.querySelectorAll('[role="tablist"] button')].map((button) => text(button))).toEqual(['Lecture', 'Section']);
    expect(id('select-attendance-group')).toBeNull();
    click('button-session-section');
    expect(sessionCalls.at(-1)).toEqual([301, 3011]);
    expect([...id<HTMLSelectElement>('select-attendance-group')!.options].map((option) => option.textContent)).toEqual([
      'Section 1 · Tue 13:00–15:00 · CS-220', 'Section 2 · Thu 13:00–15:00 · CS-221',
    ]);
    expect(text(id('text-attendance-slot'))).toBe('Section 1Tue 13:00–15:00 · CS-220');
    expect(text(element.querySelector('.ins-session'))).toBe('Section 1Sun 15 NovCompleted');
    expect(text(id('text-session-eyebrow'))).toBe('Section 1 3 · Sun 29 Nov');
    select('select-attendance-group', '2');
    expect(sessionCalls.at(-1)).toEqual([301, 3012]);
    expect([...element.querySelectorAll('tbody tr')].map((row) => text(row.querySelectorAll('td')[1]))).toEqual(['Section 2']);
  });

  it('changing the course loads its lecture and shows "Lab" for a lab course', () => {
    const { element, text, select } = render();
    select('select-attendance-course', '315');
    expect(sessionCalls.at(-1)).toEqual([315, null]);
    expect(text(element.querySelector('.page-header .eyebrow'))).toBe('2026/2027 · First Term · CS 315');
    expect([...element.querySelectorAll('[role="tablist"] button')].map((button) => button.getAttribute('data-testid'))).toEqual(['button-session-lecture', 'button-session-lab']);
    expect(text(element.querySelector('thead th:nth-child(2)'))).toBe('Lab');
  });

  it('a course with no groups: only the Lecture switch and a dash in the group column', () => {
    const { element, text, select } = render();
    select('select-attendance-course', '900');
    expect([...element.querySelectorAll('[role="tablist"] button')].map((button) => text(button))).toEqual(['Lecture']);
    expect(text(element.querySelector('tbody td.nowrap'))).toBe('—');
  });

  it('empty states: no courses, no students', () => {
    const none = render({ courses: { term: TERM, courses: [] } });
    expect(none.text(none.element.querySelector('.empty-state'))).toContain(NO_ATTENDANCE_COURSES_TEXT);
    TestBed.resetTestingModule();
    const empty = render({ emptyRoster: true });
    expect(empty.text(empty.element.querySelector('.ins-attendance-main .empty-state'))).toContain(NO_STUDENTS_TEXT);
    expect(empty.saveButton().disabled).toBe(true);
  });

  it('a failed load shows the error with Try again; a 403 shows the API message', () => {
    const failed = render({ courses: { status: 500, code: 'server_error', message: 'x' } });
    expect(failed.text(failed.id('text-attendance-error'))).toBe(ATTENDANCE_LOAD_ERROR);
    expect(failed.id('button-attendance-retry')).not.toBeNull();
    TestBed.resetTestingModule();
    const denied = render({ courses: { status: 403, code: 'permission_disabled', message: 'Turned off by the University Admin.' } });
    expect(denied.text(denied.id('text-attendance-error'))).toBe('Turned off by the University Admin.');
  });
});
