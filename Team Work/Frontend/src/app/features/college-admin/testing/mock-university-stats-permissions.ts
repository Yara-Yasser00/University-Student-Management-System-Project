import { HttpRequest } from '@angular/common/http';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  CollegeStatistics,
  CurrentUser,
  PermissionChangeLogItem,
  PermissionKey,
  PermissionRole,
  PermissionRow,
  TermLookup,
  UniversityPermissions,
  UniversityStatistics,
} from '../../../models';
import { mockStatistics, mockTermLookup } from './mock-college-exams-results';
import { MOCK_PERMISSION_DEFAULTS } from './mock-data';
import { MockHandler, MockResult, fail, ok } from './mock-http';
import { seeded } from './mock-teaching-data';
import { cairoInstant, collegeNumbers, universityState } from './mock-university-data';
import { asUniversityAdmin } from './mock-university.handlers';

const query = (request: HttpRequest<unknown>, key: string) => request.params.get(key) ?? new URL(request.urlWithParams, 'http://mock').searchParams.get(key) ?? '';
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

const LEVEL_RATE: Record<AcademicLevel, number> = { Freshman: 90, Sophomore: 85, Junior: 84, Senior: 92 };

const FAILURE_COURSES: readonly [string, string, string, number][] = [
  ['SCI', 'CHM 201', 'Organic Chemistry I', 31],
  ['SCI', 'MTH 301', 'Real Analysis', 28],
  ['EDU', 'PSY 210', 'Educational Psychology', 21],
  ['ALS', 'RUS 201', 'Russian Grammar II', 19],
  ['TH', 'HTL 220', 'Hotel Accounting', 18],
  ['SCI', 'PHY 202', 'Electromagnetism', 26],
];

export const NO_RESULTS_MESSAGE = 'No term has published results yet.';

export function mockUniversityStatistics(termID: string): MockResult {
  const terms: TermLookup[] = mockTermLookup(true);
  if (!terms.length) return fail(404, 'not_found', NO_RESULTS_MESSAGE);
  const term = termID ? terms.find((item) => String(item.termID) === termID) : terms[0];
  if (!term) return fail(404, 'not_found', 'Term not found.');
  const latest = term.termID === terms[0].termID;
  const shift = (key: string) => (latest ? 0 : Math.round((seeded(`${term.academicYear}-${term.termName}-${key}`)() - 0.5) * 8));

  const fcai = mockStatistics(String(term.termID));
  const fcaiBody = fcai.status === 200 ? (fcai.body as CollegeStatistics) : null;

  const colleges = [...universityState.colleges].sort((a, b) => a.collegeCode.localeCompare(b.collegeCode));
  const rows = colleges.map((college) => {
    const numbers = collegeNumbers(college);
    let assessed = 0;
    let passed = 0;
    if (!college.stats) {
      assessed = fcaiBody?.byLevel.reduce((sum, row) => sum + row.assessed, 0) ?? 0;
      passed = fcaiBody?.byLevel.reduce((sum, row) => sum + row.passed, 0) ?? 0;
    } else if (numbers.successRate) {
      if (latest) {
        assessed = numbers.successRate.assessed;
        passed = numbers.successRate.passed;
      } else {
        const rate = Math.max(40, Math.min(99, numbers.successRate.percent + shift(college.collegeCode)));
        assessed = Math.round(numbers.students * 0.94);
        passed = Math.round((assessed * rate) / 100);
      }
    }
    return {
      collegeCode: college.collegeCode,
      collegeNameEn: college.nameEn,
      students: numbers.students,
      levels: numbers.levels,
      assessed,
      passed,
      failed: assessed - passed,
      successRate: percent(passed, assessed),
    };
  });

  const assessed = rows.reduce((sum, row) => sum + row.assessed, 0);
  const passed = rows.reduce((sum, row) => sum + row.passed, 0);
  const byLevel = ACADEMIC_LEVEL_ORDER.map((level) => ({
    level,
    students: rows.reduce((sum, row) => sum + (row.levels.find((item) => item.level === level)?.count ?? 0), 0),
    successRate: Math.max(50, Math.min(98, LEVEL_RATE[level] + shift(level))),
  }));

  const withResults = new Set(rows.filter((row) => row.assessed > 0).map((row) => row.collegeCode));
  const nameOf = (code: string) => rows.find((row) => row.collegeCode === code)?.collegeNameEn ?? code;
  const failing = [
    ...(fcaiBody && withResults.has('FCAI') ? fcaiBody.topFailureCourses.map((row) => ({ collegeCode: 'FCAI', courseCode: row.courseCode, courseName: row.courseName, failureRate: row.failureRate })) : []),
    ...FAILURE_COURSES.filter(([code]) => withResults.has(code)).map(([collegeCode, courseCode, courseName, rate]) => ({ collegeCode, courseCode, courseName, failureRate: Math.max(5, rate + shift(courseCode)) })),
  ]
    .filter((row) => row.failureRate > 0)
    .sort((a, b) => b.failureRate - a.failureRate || a.courseCode.localeCompare(b.courseCode))
    .slice(0, 10)
    .map((row) => ({ collegeCode: row.collegeCode, collegeNameEn: nameOf(row.collegeCode), courseCode: row.courseCode, courseName: row.courseName, failureRate: row.failureRate }));

  const answer: UniversityStatistics = {
    term: { termID: term.termID, academicYear: term.academicYear, termName: term.termName },
    totals: { assessed, passed, failed: assessed - passed, successRate: percent(passed, assessed) },
    byCollege: rows.map(({ levels: _levels, ...row }) => row),
    byLevel,
    topFailureCourses: failing,
  };
  return ok(answer);
}

interface CatalogueRow {
  permissionKey: PermissionKey;
  role: PermissionRole;
  groupName: string;
  label: string;
  description: string | null;
  defaultOn: boolean;
  isLocked: boolean;
  requires: PermissionKey | null;
}

const row = (permissionKey: PermissionKey, role: PermissionRole, groupName: string, label: string, description: string, defaultOn = true, isLocked = false, requires: PermissionKey | null = null): CatalogueRow => ({
  permissionKey, role, groupName, label, description, defaultOn, isLocked, requires,
});

export const PERMISSION_CATALOGUE: readonly CatalogueRow[] = [
  row('student.viewProfile', 'Student', 'Profile', 'View profile', 'See personal and academic information on file.', true, true),
  row('student.editContact', 'Student', 'Profile', 'Edit contact details', 'Change mobile number, address and emergency contact.'),
  row('student.registerCourses', 'Student', 'Registration', 'Register courses', 'Add and remove courses while the registration period is open.'),
  row('student.printRegistration', 'Student', 'Registration', 'Print registration form', 'Print or download the official registration form.'),
  row('student.viewSchedule', 'Student', 'Academic records', 'View schedule', 'See the weekly timetable of registered courses.', true, true),
  row('student.viewAttendance', 'Student', 'Academic records', 'View attendance', 'See attendance percentage and lecture details.'),
  row('student.viewGrades', 'Student', 'Academic records', 'View published grades', 'See course results after the college publishes them.'),
  row('student.viewExams', 'Student', 'Academic records', 'View exam schedule', 'See midterm and final exam dates, rooms and seat numbers.'),
  row('student.downloadTranscript', 'Student', 'Academic records', 'Download transcript', 'Print or download the academic transcript.'),
  row('instructor.editContact', 'Instructor', 'Profile', 'Edit contact details', 'Change mobile number, office and emergency contact.'),
  row('instructor.recordAttendance', 'Instructor', 'Attendance', 'Record attendance', 'Mark students present, late or absent for current lectures, sections and labs.'),
  row('instructor.editCompletedAttendance', 'Instructor', 'Attendance', 'Edit attendance of completed lectures', 'Change attendance after a lecture has ended. Off by default to protect records.', false, false, 'instructor.recordAttendance'),
  row('instructor.enterGrades', 'Instructor', 'Grades', 'Enter grades', 'Fill grade components in the gradebook and save drafts.'),
  row('instructor.submitGrades', 'Instructor', 'Grades', 'Submit grades to college', 'Send a completed gradebook to the College Admin for approval.', true, false, 'instructor.enterGrades'),
  row('instructor.viewAdvisees', 'Instructor', 'Advising', 'View advisee records', 'Open academic records of students assigned for advising.'),
  row('instructor.exportRoster', 'Instructor', 'Courses', 'Export course roster', 'Download the list of students enrolled in a course.'),
  row('college.manageStudents', 'CollegeAdmin', 'People', 'Manage students', 'Add, edit, activate and deactivate student records.'),
  row('college.manageInstructors', 'CollegeAdmin', 'People', 'Manage instructors', 'Add, edit, activate and deactivate instructor records.'),
  row('college.assignAdvisors', 'CollegeAdmin', 'People', 'Assign academic advisors', 'Choose the academic advisor for each student.'),
  row('college.manageDepartments', 'CollegeAdmin', 'Structure', 'Manage departments', 'Add, edit and deactivate departments.'),
  row('college.manageCourses', 'CollegeAdmin', 'Structure', 'Manage courses', 'Edit the course catalogue, credits and prerequisites.'),
  row('college.editRules', 'CollegeAdmin', 'Structure', 'Edit academic rules', 'Change level progression, credit load and attendance thresholds.'),
  row('college.lectureSchedule', 'CollegeAdmin', 'Scheduling', 'Build and publish lecture schedule', 'Assign instructors, rooms and times, then publish to students.'),
  row('college.registrationPeriod', 'CollegeAdmin', 'Scheduling', 'Control registration period', 'Set registration dates'),
  row('college.overrideRegistration', 'CollegeAdmin', 'Scheduling', 'Override registration manually', 'Close or reopen registration immediately, outside the saved dates.', true, false, 'college.registrationPeriod'),
  row('college.exams', 'CollegeAdmin', 'Scheduling', 'Schedule and publish exams', 'Create exam timetables, rooms, committees and seat numbers.'),
  row('college.approveResults', 'CollegeAdmin', 'Results', 'Approve results', 'Approve submitted course results or return them to the instructor.'),
  row('college.publishResults', 'CollegeAdmin', 'Results', 'Publish results', 'Make approved results visible to students.', true, false, 'college.approveResults'),
  row('college.correctGrades', 'CollegeAdmin', 'Results', 'Correct grades (with reason)', 'Change a student grade after submission. Every correction is logged.'),
  row('college.viewStatistics', 'CollegeAdmin', 'Reports', 'View statistics', 'See success rates and enrollment statistics for the college.', true, true),
];

const catalogueRow = (key: string) => PERMISSION_CATALOGUE.find((item) => item.permissionKey === key);
const ROLES: readonly PermissionRole[] = ['Student', 'Instructor', 'CollegeAdmin'];

const STARTING_VALUES: Readonly<Record<PermissionKey, boolean>> = { ...MOCK_PERMISSION_DEFAULTS };

const seedLog = (): PermissionChangeLogItem[] => [
  { changeID: 2, changedAt: cairoInstant('2026-10-02', 10, 14), changedByName: 'Hany Abbas', role: 'Instructor', permissionKey: 'instructor.editCompletedAttendance', permissionLabel: 'Edit attendance of completed lectures', newIsEnabled: false },
  { changeID: 1, changedAt: cairoInstant('2026-09-15', 12, 40), changedByName: 'Hany Abbas', role: 'Student', permissionKey: 'student.downloadTranscript', permissionLabel: 'Download transcript', newIsEnabled: true },
];

let changeLog = seedLog();

export function resetMockPermissions(): void {
  Object.assign(MOCK_PERMISSION_DEFAULTS, STARTING_VALUES);
  changeLog = seedLog();
}

const stored = (key: PermissionKey) => catalogueRow(key)?.isLocked || MOCK_PERMISSION_DEFAULTS[key];

export function mockUniversityPermissions(): UniversityPermissions {
  const permissions: PermissionRow[] = PERMISSION_CATALOGUE.map((item) => ({ ...item, isEnabled: !!stored(item.permissionKey) }));
  return {
    permissions,
    summary: ROLES.map((role) => {
      const list = permissions.filter((item) => item.role === role);
      return { role, enabled: list.filter((item) => item.isEnabled).length, total: list.length };
    }),
  };
}

const CHANGES_NOT_VALID = 'The value is not valid.';

export function savePermissions(user: CurrentUser, body: unknown): MockResult {
  const raw = (body as { changes?: unknown } | null)?.changes;
  const readable = Array.isArray(raw) && raw.every((item) => item && typeof item === 'object' && typeof (item as Record<string, unknown>)['permissionKey'] === 'string' && typeof (item as Record<string, unknown>)['isEnabled'] === 'boolean');
  if (!readable) return fail(400, 'validation_error', CHANGES_NOT_VALID, { changes: CHANGES_NOT_VALID });
  const changes = raw as { permissionKey: string; isEnabled: boolean }[];

  const messages: string[] = [];
  const add = (message: string) => !messages.includes(message) && messages.push(message);
  const seen = new Set<string>();
  for (const change of changes) {
    if (seen.has(change.permissionKey)) add(`${change.permissionKey} appears more than once.`);
    seen.add(change.permissionKey);
    if (!catalogueRow(change.permissionKey)) add(`Unknown permission ${change.permissionKey}.`);
  }
  const requested = new Map(changes.filter((change) => catalogueRow(change.permissionKey)).map((change) => [change.permissionKey as PermissionKey, change.isEnabled]));
  const finalValue = (key: PermissionKey) => (requested.has(key) ? requested.get(key)! : !!stored(key));
  for (const [key, isEnabled] of requested) {
    const item = catalogueRow(key)!;
    if (item.isLocked && !isEnabled) add(`${item.label} is locked and cannot be switched off.`);
    if (isEnabled && item.requires && !finalValue(item.requires)) add(`${item.label} needs ${catalogueRow(item.requires)!.label} to be on.`);
  }
  if (messages.length) {
    const sentence = messages.join(' ');
    return fail(400, 'validation_error', sentence, { changes: sentence });
  }

  const written: { key: PermissionKey; value: boolean }[] = [];
  const write = (key: PermissionKey, value: boolean) => {
    if (!!stored(key) === value) return;
    MOCK_PERMISSION_DEFAULTS[key] = value;
    written.push({ key, value });
  };
  for (const [key, isEnabled] of requested) write(key, isEnabled);
  for (const item of PERMISSION_CATALOGUE) if (item.requires && !stored(item.requires) && stored(item.permissionKey)) write(item.permissionKey, false);

  const changedAt = new Date().toISOString();
  let nextID = Math.max(0, ...changeLog.map((item) => item.changeID));
  const rows = written.map(({ key, value }) => {
    const item = catalogueRow(key)!;
    return { changeID: ++nextID, changedAt, changedByName: user.nameEn, role: item.role, permissionKey: key, permissionLabel: item.label, newIsEnabled: value };
  });
  changeLog = [...rows.reverse(), ...changeLog];
  return ok(mockUniversityPermissions());
}

export function mockPermissionChangeLog(pageText: string, sizeText: string): MockResult {
  const page = Math.max(1, Number.parseInt(pageText, 10) || 1);
  const pageSize = Math.min(200, Math.max(1, Number.parseInt(sizeText, 10) || 30));
  const sorted = [...changeLog].sort((a, b) => b.changedAt.localeCompare(a.changedAt) || b.changeID - a.changeID);
  return ok({ items: sorted.slice((page - 1) * pageSize, page * pageSize).map((item) => ({ ...item })), page, pageSize, totalCount: sorted.length });
}

export const mockUniversityStatsPermissionsHandlers: MockHandler[] = [
  { method: 'GET', urlPattern: /^\/university\/statistics$/, handle: (request) => asUniversityAdmin(request, () => mockUniversityStatistics(query(request, 'termID'))) },
  { method: 'GET', urlPattern: /^\/university\/permissions$/, handle: (request) => asUniversityAdmin(request, () => ok(mockUniversityPermissions())) },
  { method: 'PUT', urlPattern: /^\/university\/permissions$/, handle: (request) => asUniversityAdmin(request, (user) => savePermissions(user, request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/university\/permissions\/change-log$/,
    handle: (request) => asUniversityAdmin(request, () => mockPermissionChangeLog(query(request, 'page'), query(request, 'pageSize'))),
  },
];
