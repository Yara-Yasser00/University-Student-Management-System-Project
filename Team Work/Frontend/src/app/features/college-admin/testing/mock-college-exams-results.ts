import { HttpRequest } from '@angular/common/http';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  CollegeExam,
  CollegeExams,
  CollegeResultDetail,
  CollegeResultRow,
  CollegeResults,
  CollegeStatistics,
  CurrentUser,
  ExamConflict,
  ExamItem,
  ExamType,
  GradeComponent,
  OfferingLookup,
  PermissionKey,
  ResultStatus,
  StatisticsOutcome,
  TermLookup,
  TermName,
  sameLevelCoursesClash,
} from '../../../models';
import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import { MockEnrollment, MockExam, MockOffering, OTHER_RESULT_STATUS, ROOMS, collegeState, fillSeats, offeringRoster } from './mock-college-admin-data';
import { MOCK_CURRENT_TERM, mockPermission } from './mock-data';
import { fail, MockHandler, MockResult, ok, permissionDisabled } from './mock-http';
import { DEPRIVED_FINAL_MESSAGE, INVALID_VALUE_MESSAGE, MARKS_INVALID_MESSAGE, MockLimits, limitsOf, markError, rowResult } from './mock-grading';
import { MockGradeKey, MockGradebook, MockGradebookStatus, TEACHING_COURSES, mockGradebook, mockGradebookOf, seedGradebook, seeded, teachingCourse, teachingDeprived, teachingLimits } from './mock-teaching-data';

export function mockCourseLimits(code: string): MockLimits {
  const teaching = TEACHING_COURSES.find((item) => item.code === code);
  if (teaching) return teachingLimits(teaching);
  const course = collegeState.courses.find((item) => item.code === code);
  return limitsOf(code, course ? course.activityType !== 'None' : true);
}

function asCollegeAdmin(request: HttpRequest<unknown>, run: (user: CurrentUser) => MockResult): MockResult {
  const user = mockUserFromRequest(request);
  if (!user) return unauthorized();
  if (user.role !== 'CollegeAdmin') return fail(403, 'forbidden', 'College Admins only.');
  return run(user);
}

function denied(user: CurrentUser, key: PermissionKey): MockResult | null {
  return mockPermission(user.loginID, key) ? null : permissionDisabled();
}

const query = (request: HttpRequest<unknown>, key: string) => request.params.get(key) ?? new URL(request.urlWithParams, 'http://mock').searchParams.get(key) ?? '';
const termOf = () => ({ academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName });
const courseOf = (code: string) => collegeState.courses.find((item) => item.code === code);
const levelOf = (offering: MockOffering): AcademicLevel => courseOf(offering.code)?.level ?? 'Freshman';
const instructorName = (staffID: number) => collegeState.instructors.find((item) => item.staffID === staffID)?.nameEn ?? '';
const offeringByID = (offeringID: number) => collegeState.offerings.find((item) => item.offeringID === offeringID);
const notFound = () => fail(404, 'not_found', 'Course results not found.');
const isType = (value: unknown): value is ExamType => value === 'Midterm' || value === 'Final';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function conflictDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]} ${String(day).padStart(2, '0')} ${MONTHS[month - 1]} ${year}`;
}

export const EXAM_TYPE_MESSAGE = 'Choose Midterm or Final.';
export const EXAM_EXISTS_MESSAGE = (type: ExamType) => `This course already has a ${type} exam.`;
export const EXAM_DATE_MESSAGE = 'Choose the exam date.';
export const EXAM_START_MESSAGE = 'Choose the start time.';
export const EXAM_END_MESSAGE = 'The end time must be after the start time.';
export const EXAM_ROOM_MESSAGE = 'Choose a room from the list.';
export const EXAM_COMMITTEE_MESSAGE = 'Enter the committee name.';
export const EXAM_HEAD_MESSAGE = 'Choose an active instructor of this college as the committee head.';
export const EXAM_OFFERING_MESSAGE = 'Choose a course offered this term.';
export const EXAM_IDS_MESSAGE = 'Choose exams of this type in this term.';
export const CONFLICTS_EXIST_MESSAGE = 'Fix the exam conflicts before publishing.';

const roomOf = (code: string) => ROOMS.find((room) => room.roomCode === code);
const registeredOf = (exam: MockExam) => {
  const offering = offeringByID(exam.offeringID);
  return offering ? offeringRoster(offering.offeringID, offering.code).length : 0;
};
const codeOf = (exam: MockExam) => offeringByID(exam.offeringID)?.code ?? '';
const examLevel = (exam: MockExam) => courseOf(codeOf(exam))?.level;
const examStudentsShared = (a: MockExam, b: MockExam) => sameLevelCoursesClash(courseOf(codeOf(a))?.departmentIDs ?? [], courseOf(codeOf(b))?.departmentIDs ?? []);
const sortExams = (exams: readonly MockExam[]) => [...exams].sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`) || a.examID - b.examID);

export function examConflicts(exams: readonly MockExam[], onlyID?: number): ExamConflict[] {
  const list: ExamConflict[] = [];
  const sorted = sortExams(exams);
  sorted.forEach((a, index) => {
    if (onlyID !== undefined && a.examID !== onlyID) return;
    const room = roomOf(a.roomCode);
    const registered = registeredOf(a);
    if (room && registered > room.capacity) {
      list.push({ type: 'capacity', first: codeOf(a), second: null, date: conflictDate(a.date), from: `${a.start}:00`, to: `${a.end}:00`, message: `${codeOf(a)} has ${registered} students but ${a.roomCode} seats ${room.capacity}.` });
    }
    sorted.forEach((b, other) => {
      if (other === index || a.type !== b.type || (onlyID === undefined && other < index)) return;
      if (a.date !== b.date || !(a.start < b.end && b.start < a.end)) return;
      const from = a.start > b.start ? a.start : b.start;
      const to = a.end < b.end ? a.end : b.end;
      const base = { first: codeOf(a), second: codeOf(b), date: conflictDate(a.date), from: `${from}:00`, to: `${to}:00` };
      if (a.roomCode === b.roomCode) list.push({ ...base, type: 'room', message: `${a.roomCode} is booked for ${codeOf(b)} at the same time on ${conflictDate(a.date)}.` });
      else if (examLevel(a) && examLevel(a) === examLevel(b) && examStudentsShared(a, b)) list.push({ ...base, type: 'level', message: `${examLevel(a)} students have ${codeOf(a)} and ${codeOf(b)} at the same time on ${conflictDate(a.date)}.` });
    });
  });
  return list;
}

const examsOfType = (type: ExamType) => collegeState.exams.filter((exam) => exam.type === type);

export function examConflictCount(): number {
  return examConflicts(examsOfType('Midterm')).length + examConflicts(examsOfType('Final')).length;
}

function examItem(exam: MockExam): CollegeExam {
  const offering = offeringByID(exam.offeringID)!;
  const course = courseOf(offering.code);
  return {
    examID: exam.examID,
    offeringID: exam.offeringID,
    courseCode: offering.code,
    courseName: course?.name ?? '',
    level: levelOf(offering),
    examDate: exam.date,
    startTime: `${exam.start}:00`,
    endTime: `${exam.end}:00`,
    roomCode: exam.roomCode,
    roomCapacity: roomOf(exam.roomCode)?.capacity ?? 0,
    registeredCount: registeredOf(exam),
    committeeName: exam.committee,
    headStaffID: exam.headStaffID,
    headName: instructorName(exam.headStaffID),
    seatsAssigned: Object.keys(exam.seats).length > 0,
  };
}

const typeRequired = () => fail(400, 'validation_error', 'Check the highlighted fields.', { type: EXAM_TYPE_MESSAGE });

export function mockCollegeExams(type: ExamType, level: string): CollegeExams {
  const all = examsOfType(type);
  return {
    term: termOf(),
    type,
    status: collegeState.examStatus[type],
    statuses: { ...collegeState.examStatus },
    exams: sortExams(all).filter((exam) => !level || examLevel(exam) === level).map(examItem),
    conflicts: examConflicts(all),
  };
}

function listExams(request: HttpRequest<unknown>): MockResult {
  const type = query(request, 'type');
  if (!isType(type)) return typeRequired();
  return ok(mockCollegeExams(type, query(request, 'level')));
}

function offeringLookup(): OfferingLookup[] {
  return collegeState.offerings
    .map((offering) => ({ offeringID: offering.offeringID, courseCode: offering.code, courseName: courseOf(offering.code)?.name ?? '', level: levelOf(offering) }))
    .sort((a, b) => a.courseCode.localeCompare(b.courseCode));
}

const hhmm = (value: unknown) => (typeof value === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(value) ? value.slice(0, 5) : null);
const isoDate = (value: unknown) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? value : null);
const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

interface ExamInput {
  date: string;
  start: string;
  end: string;
  roomCode: string;
  committee: string;
  headStaffID: number;
}

function readExam(body: Record<string, unknown>): { input: ExamInput | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const date = isoDate(body['examDate']);
  const start = hhmm(body['startTime']);
  const end = hhmm(body['endTime']);
  const committee = text(body['committeeName']);
  const head = body['headStaffID'];
  if (!date) errors['examDate'] = EXAM_DATE_MESSAGE;
  if (!start) errors['startTime'] = EXAM_START_MESSAGE;
  if (!end || (start && end <= start)) errors['endTime'] = EXAM_END_MESSAGE;
  if (!roomOf(String(body['roomCode'] ?? ''))) errors['roomCode'] = EXAM_ROOM_MESSAGE;
  if (!committee) errors['committeeName'] = EXAM_COMMITTEE_MESSAGE;
  if (typeof head !== 'number' || !collegeState.instructors.some((item) => item.staffID === head && item.status === 'Active')) errors['headStaffID'] = EXAM_HEAD_MESSAGE;
  if (Object.keys(errors).length) return { input: null, errors };
  return { input: { date: date!, start: start!, end: end!, roomCode: String(body['roomCode']), committee: committee!, headStaffID: head as number }, errors };
}

function markExamsEdited(type: ExamType): void {
  if (collegeState.examStatus[type] === 'Published') collegeState.examStatus[type] = 'UnpublishedChanges';
}

function commitExam(next: MockExam, others: readonly MockExam[], status: number): MockResult {
  const conflicts = examConflicts([...others.filter((exam) => exam.type === next.type), next], next.examID);
  if (conflicts.length) return { status: 409, body: { code: 'exam_conflict', message: conflicts[0].message, conflicts } };
  collegeState.exams = [...others, next];
  markExamsEdited(next.type);
  return ok(examItem(next), status);
}

function createExam(user: CurrentUser, body: unknown): MockResult {
  const blocked = denied(user, 'college.exams');
  if (blocked) return blocked;
  const input = (body ?? {}) as Record<string, unknown>;
  const { input: exam, errors } = readExam(input);
  const offering = typeof input['offeringID'] === 'number' ? offeringByID(input['offeringID']) : undefined;
  if (!offering) errors['offeringID'] = EXAM_OFFERING_MESSAGE;
  if (!isType(input['examType'])) errors['examType'] = EXAM_TYPE_MESSAGE;
  if (Object.keys(errors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', errors);
  const type = input['examType'] as ExamType;
  if (collegeState.exams.some((item) => item.offeringID === offering!.offeringID && item.type === type)) return fail(409, 'exam_exists', EXAM_EXISTS_MESSAGE(type));
  const examID = Math.max(0, ...collegeState.exams.map((item) => item.examID)) + 1;
  return commitExam({ examID, offeringID: offering!.offeringID, type, ...exam!, seats: {} }, collegeState.exams, 201);
}

function updateExam(user: CurrentUser, id: string, body: unknown): MockResult {
  const blocked = denied(user, 'college.exams');
  if (blocked) return blocked;
  const existing = collegeState.exams.find((item) => String(item.examID) === id);
  if (!existing) return fail(404, 'not_found', 'Exam not found.');
  const { input: exam, errors } = readExam((body ?? {}) as Record<string, unknown>);
  if (!exam) return fail(400, 'validation_error', 'Check the highlighted fields.', errors);
  return commitExam({ ...existing, ...exam }, collegeState.exams.filter((item) => item !== existing), 200);
}

function assignSeats(user: CurrentUser, request: HttpRequest<unknown>): MockResult {
  const blocked = denied(user, 'college.exams');
  if (blocked) return blocked;
  const type = query(request, 'type');
  if (!isType(type)) return typeRequired();
  const ids = ((request.body ?? {}) as { examIDs?: unknown }).examIDs;
  const exams = Array.isArray(ids) ? ids.map((id) => collegeState.exams.find((item) => item.examID === id && item.type === type)) : [];
  if (!Array.isArray(ids) || exams.some((item) => !item)) return fail(400, 'validation_error', 'Check the highlighted fields.', { examIDs: EXAM_IDS_MESSAGE });
  let assignedCount = 0;
  for (const exam of exams as MockExam[]) {
    const offering = offeringByID(exam.offeringID)!;
    assignedCount += fillSeats(exam.seats, offeringRoster(offering.offeringID, offering.code));
  }
  if (assignedCount) markExamsEdited(type);
  return ok({ assignedCount });
}

function publishExams(user: CurrentUser, request: HttpRequest<unknown>): MockResult {
  const blocked = denied(user, 'college.exams');
  if (blocked) return blocked;
  const type = query(request, 'type');
  if (!isType(type)) return typeRequired();
  const conflicts = examConflicts(examsOfType(type));
  if (conflicts.length) return { status: 409, body: { code: 'conflicts_exist', message: CONFLICTS_EXIST_MESSAGE, conflicts } };
  collegeState.examStatus[type] = 'Published';
  return ok({ status: 'Published', publishedAt: new Date().toISOString() });
}

export function studentExamRows(loginID: string, codes: readonly string[], deprivedCodes: ReadonlySet<string> = new Set()): ExamItem[] {
  return sortExams(collegeState.exams)
    .filter((exam) => collegeState.examStatus[exam.type] !== 'Draft' && codes.includes(codeOf(exam)))
    .map((exam) => ({
      examID: exam.examID,
      offeringID: exam.offeringID,
      courseCode: codeOf(exam),
      courseName: courseOf(codeOf(exam))?.name ?? '',
      examType: exam.type,
      examDate: exam.date,
      startTime: `${exam.start}:00`,
      endTime: `${exam.end}:00`,
      committeeName: exam.committee,
      roomCode: exam.roomCode,
      seatNumber: exam.seats[loginID] ?? null,
      completed: exam.date < '2026-10-12',
      deprived: exam.type === 'Final' && deprivedCodes.has(codeOf(exam)),
    }));
}

export const RESULTS_INVALID_STATUS = {
  approve: 'Only submitted results can be approved.',
  return: 'Only submitted results can be returned.',
  publish: 'Only approved results can be published.',
  correct: 'Marks can be corrected only after the results are published.',
};
export const RETURN_REASON_MESSAGE = 'Enter the reason for returning the results.';
export const RETURN_REASON_LENGTH_MESSAGE = 'The reason must be 300 characters or fewer.';
export const CORRECTION_REASON_MESSAGE = 'Required. Example: Midterm re-marked after student appeal.';
export const NO_MARK_CHANGED_MESSAGE = 'No mark was changed.';
export const COMPONENT_TWICE_MESSAGE = 'Each mark can be changed only once in a correction.';
export const COMPONENT_UNKNOWN_MESSAGE = 'Choose Attendance, Practical, Midterm, Oral or Final.';
export const CORRECTION_STUDENT_MESSAGE = 'This student is not enrolled in this course.';
const COMPONENT_KEY: Record<GradeComponent, MockGradeKey> = { Attendance: 'attendance', Practical: 'practical', Midterm: 'midterm', Oral: 'oral', Final: 'final' };

const SEEDED_CORRECTIONS: { component: GradeComponent; change: number; reason: string; at: string }[] = [
  { component: 'Midterm', change: -3, reason: 'Midterm re-marked after student appeal.', at: '2026-11-30T09:15:00Z' },
  { component: 'Oral', change: -2, reason: 'Oral mark entered for the wrong student.', at: '2026-11-30T09:20:00Z' },
];
const CORRECTED_OFFERING = 330;
const CORRECTED_CODE = 'IS 330';

export function offeringBook(offering: MockOffering): MockGradebook {
  const teaching = teachingCourse(offering.offeringID);
  if (teaching) return mockGradebook(teaching);
  return mockGradebookOf(offering.offeringID, () => {
    const roster = offeringRoster(offering.offeringID, offering.code);
    const book = seedGradebook(offering.code, roster.map((item) => item.loginID), (OTHER_RESULT_STATUS[offering.code] ?? 'Draft') as MockGradebookStatus, null, mockCourseLimits(offering.code));
    roster.forEach((item, index) => {
      const marks = book.marks.get(item.loginID)!;
      if (index % 5 === 2 && marks.final !== null) book.marks.set(item.loginID, { ...marks, midterm: marks.midterm === null ? null : 2, final: 6 });
    });
    if (offering.offeringID === CORRECTED_OFFERING) seedCorrections(book, roster);
    return book;
  });
}

function seedCorrections(book: MockGradebook, roster: readonly MockEnrollment[]): void {
  const students = [...roster].sort((a, b) => a.nameEn.localeCompare(b.nameEn)).slice(0, SEEDED_CORRECTIONS.length);
  collegeState.corrections.set(
    CORRECTED_OFFERING,
    SEEDED_CORRECTIONS.map((seed, index) => {
      const student = students[index];
      const key = COMPONENT_KEY[seed.component];
      const newMark = book.marks.get(student.loginID)![key]!;
      const limit = mockCourseLimits(CORRECTED_CODE)[key];
      const before = newMark - seed.change;
      const oldMark = before <= limit ? before : Math.max(0, newMark + seed.change);
      return { correctionID: index + 1, studentNameEn: student.nameEn, component: seed.component, oldMark, newMark, reason: seed.reason, correctedByName: 'Sara Adel', correctedAt: seed.at };
    }),
  );
}

export function offeringResultStatus(offering: MockOffering): ResultStatus {
  return offeringBook(offering).status;
}

interface RowResult {
  enrollment: MockEnrollment;
  marks: Record<MockGradeKey, number | null>;
  total: number | null;
  letter: string | null;
  passed: boolean | null;
  deprived: boolean;
}

function deprivedIn(offering: MockOffering, loginID: string): boolean {
  const teaching = teachingCourse(offering.offeringID);
  return teaching ? teachingDeprived(teaching, loginID) : false;
}

export function offeringLimits(offering: MockOffering): MockLimits {
  return mockCourseLimits(offering.code);
}

function resultRows(offering: MockOffering): RowResult[] {
  const book = offeringBook(offering);
  const limits = offeringLimits(offering);
  return offeringRoster(offering.offeringID, offering.code).map((enrollment) => {
    const stored = book.marks.get(enrollment.loginID) ?? { attendance: null, practical: null, midterm: null, oral: null, final: null };
    const deprived = deprivedIn(offering, enrollment.loginID);
    return { enrollment, deprived, ...rowResult(stored, limits, deprived) };
  });
}

function outcome(rows: readonly RowResult[]): { passed: number; failed: number; incomplete: number } {
  const complete = rows.filter((row) => row.total !== null);
  const passed = complete.filter((row) => row.passed === true).length;
  return { passed, failed: complete.length - passed, incomplete: rows.length - complete.length };
}

const rate = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

function resultRow(offering: MockOffering): CollegeResultRow {
  const status = offeringResultStatus(offering);
  const rows = resultRows(offering);
  const { passed, failed } = outcome(rows);
  return {
    offeringID: offering.offeringID,
    courseCode: offering.code,
    courseName: courseOf(offering.code)?.name ?? '',
    level: levelOf(offering),
    instructorName: instructorName(offering.staffID),
    studentCount: rows.length,
    passRate: status === 'Draft' || status === 'Returned' || passed + failed === 0 ? null : rate(passed, passed + failed),
    status,
  };
}

const sortedOfferings = () => [...collegeState.offerings].sort((a, b) => a.code.localeCompare(b.code));

export function mockCollegeResults(level: string, status: string): CollegeResults {
  const atLevel = sortedOfferings().filter((offering) => !level || levelOf(offering) === level);
  const rows = atLevel.map(resultRow);
  const count = (value: ResultStatus) => rows.filter((row) => row.status === value).length;
  return {
    term: termOf(),
    counts: { draft: count('Draft'), submitted: count('Submitted'), approved: count('Approved'), returned: count('Returned'), published: count('Published') },
    items: rows.filter((row) => !status || row.status === status),
  };
}

export function mockResultDetail(offering: MockOffering): CollegeResultDetail {
  const book = offeringBook(offering);
  const course = courseOf(offering.code);
  const rows = resultRows(offering);
  const { passed, failed, incomplete } = outcome(rows);
  return {
    term: termOf(),
    course: { offeringID: offering.offeringID, courseCode: offering.code, courseName: course?.name ?? '', level: levelOf(offering), creditHours: course?.credits ?? 0 },
    instructorName: instructorName(offering.staffID),
    status: book.status,
    returnReason: book.status === 'Returned' ? book.returnReason : null,
    limits: { ...offeringLimits(offering) },
    summary: { passed, failed, successRate: rate(passed, passed + failed), incomplete },
    students: rows
      .map(({ enrollment, marks, total, letter, passed: pass, deprived }) => ({
        enrollmentID: enrollment.enrollmentID,
        studentID: enrollment.studentID,
        loginID: enrollment.loginID,
        nameEn: enrollment.nameEn,
        marks,
        total,
        letter,
        result: pass === null ? null : pass ? ('Passed' as const) : ('Failed' as const),
        deprived,
      }))
      .sort((a, b) => a.nameEn.localeCompare(b.nameEn)),
    corrections: (collegeState.corrections.get(offering.offeringID) ?? []).map((row) => ({ ...row })),
  };
}

function findOffering(id: string): MockOffering | undefined {
  return /^\d+$/.test(id) ? offeringByID(Number(id)) : undefined;
}

type ResultAction = 'approve' | 'return' | 'publish';

function resultAction(user: CurrentUser, id: string, action: ResultAction, body: unknown): MockResult {
  const offering = findOffering(id);
  if (!offering) return notFound();
  const blocked = denied(user, action === 'publish' ? 'college.publishResults' : 'college.approveResults');
  if (blocked) return blocked;
  const book = offeringBook(offering);
  const from: MockGradebookStatus = action === 'publish' ? 'Approved' : 'Submitted';
  if (book.status !== from) return fail(409, 'invalid_status', RESULTS_INVALID_STATUS[action]);
  if (action === 'return') {
    const reason = (body as { reason?: unknown } | null)?.reason;
    if (typeof reason !== 'string' || !reason.trim()) return fail(400, 'validation_error', RETURN_REASON_MESSAGE, { reason: RETURN_REASON_MESSAGE });
    if (reason.length > 300) return fail(400, 'validation_error', RETURN_REASON_LENGTH_MESSAGE, { reason: RETURN_REASON_LENGTH_MESSAGE });
    book.status = 'Returned';
    book.returnReason = reason;
  } else {
    book.status = action === 'approve' ? 'Approved' : 'Published';
  }
  return ok(mockResultDetail(offering));
}

function correctMarks(user: CurrentUser, id: string, body: unknown): MockResult {
  const offering = findOffering(id);
  if (!offering) return notFound();
  const blocked = denied(user, 'college.correctGrades');
  if (blocked) return blocked;
  const book = offeringBook(offering);
  if (book.status !== 'Published') return fail(409, 'invalid_status', RESULTS_INVALID_STATUS.correct);
  const input = (body ?? {}) as { enrollmentID?: unknown; reason?: unknown; changes?: unknown };
  const errors: Record<string, string> = {};
  const enrollment = offeringRoster(offering.offeringID, offering.code).find((item) => item.enrollmentID === input.enrollmentID);
  if (!enrollment) errors['enrollmentID'] = CORRECTION_STUDENT_MESSAGE;
  if (typeof input.reason !== 'string' || !input.reason.trim()) errors['reason'] = CORRECTION_REASON_MESSAGE;
  const changes = Array.isArray(input.changes) ? (input.changes as { component?: unknown; newMark?: unknown }[]) : [];
  const limits = offeringLimits(offering);
  const deprived = enrollment ? deprivedIn(offering, enrollment.loginID) : false;
  const seen = new Set<string>();
  changes.forEach((change, index) => {
    if (errors['changes']) return;
    const key = COMPONENT_KEY[change?.component as GradeComponent];
    if (!key) {
      errors['changes'] = COMPONENT_UNKNOWN_MESSAGE;
      return;
    }
    if (seen.has(key)) {
      errors['changes'] = COMPONENT_TWICE_MESSAGE;
      return;
    }
    seen.add(key);
    const mark = change.newMark;
    const error = deprived && key === 'final' && limits.final > 0 ? DEPRIVED_FINAL_MESSAGE : mark === null || mark === undefined ? INVALID_VALUE_MESSAGE : markError(key, mark, limits, false);
    if (error) errors[`changes[${index}].newMark`] = error;
  });
  const markErrors = Object.keys(errors).some((field) => /^changes\[\d+\]\.newMark$/.test(field));
  if (Object.keys(errors).length) return fail(400, 'validation_error', markErrors ? MARKS_INVALID_MESSAGE : Object.values(errors)[0], errors);
  const marks = book.marks.get(enrollment!.loginID) ?? { attendance: null, practical: null, midterm: null, oral: null, final: null };
  const real = changes.filter((change) => marks[COMPONENT_KEY[change.component as GradeComponent]] !== change.newMark);
  if (!real.length) return fail(400, 'validation_error', NO_MARK_CHANGED_MESSAGE, { changes: NO_MARK_CHANGED_MESSAGE });
  const rows = collegeState.corrections.get(offering.offeringID) ?? [];
  let nextID = Math.max(0, ...[...collegeState.corrections.values()].flat().map((row) => row.correctionID)) + 1;
  const now = new Date().toISOString();
  const updated = { ...marks };
  for (const change of real) {
    const key = COMPONENT_KEY[change.component as GradeComponent];
    rows.push({ correctionID: nextID++, studentNameEn: enrollment!.nameEn, component: change.component as GradeComponent, oldMark: marks[key], newMark: change.newMark as number, reason: input.reason as string, correctedByName: user.nameEn, correctedAt: now });
    updated[key] = change.newMark as number;
  }
  book.marks.set(enrollment!.loginID, updated);
  collegeState.corrections.set(offering.offeringID, rows);
  return ok(mockResultDetail(offering));
}

export function dashboardSuccess(): { passed: number; failed: number; courseCount: number } {
  let passed = 0;
  let failed = 0;
  let courseCount = 0;
  for (const offering of collegeState.offerings) {
    const status = offeringResultStatus(offering);
    if (status !== 'Approved' && status !== 'Published') continue;
    courseCount++;
    const result = outcome(resultRows(offering));
    passed += result.passed;
    failed += result.failed;
  }
  return { passed, failed, courseCount };
}

export function publishedCourseMarks(loginID: string, codes: readonly string[]): [string, string, number, number][] {
  const list: [string, string, number, number][] = [];
  for (const offering of sortedOfferings()) {
    if (!codes.includes(offering.code) || offeringResultStatus(offering) !== 'Published') continue;
    const row = resultRows(offering).find((item) => item.enrollment.loginID === loginID);
    const course = courseOf(offering.code);
    if (row?.total != null && course) list.push([offering.code, course.name, course.credits, row.total]);
  }
  return list;
}

interface TermInfo {
  termID: number;
  academicYear: string;
  termName: TermName;
}

const CURRENT: TermInfo = { termID: MOCK_CURRENT_TERM.termID, academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName };
const PAST_TERMS: (TermInfo & { withResults: boolean })[] = [
  { termID: 12, academicYear: '2025/2026', termName: 'Second', withResults: true },
  { termID: 11, academicYear: '2025/2026', termName: 'First', withResults: true },
  { termID: 10, academicYear: '2024/2025', termName: 'Second', withResults: true },
  { termID: 9, academicYear: '2024/2025', termName: 'First', withResults: false },
];

const currentHasResults = () => collegeState.offerings.some((offering) => offeringResultStatus(offering) === 'Published');

export function mockTermLookup(withResults: boolean): TermLookup[] {
  const terms: TermLookup[] = [
    ...(!withResults || currentHasResults() ? [{ ...CURRENT, isCurrent: true }] : []),
    ...PAST_TERMS.filter((term) => !withResults || term.withResults).map(({ termID, academicYear, termName }) => ({ termID, academicYear, termName, isCurrent: false })),
  ];
  return terms;
}

const outcomeOf = (assessed: number, passed: number): StatisticsOutcome => ({ assessed, passed, failed: assessed - passed, successRate: rate(passed, assessed) });

const PAST_LEVEL_BASE: Record<AcademicLevel, number> = { Freshman: 2430, Sophomore: 2180, Junior: 2050, Senior: 1610 };

function pastStatistics(term: TermInfo): CollegeStatistics {
  const random = seeded(`${term.academicYear}-${term.termName}-statistics`);
  const byLevel = ACADEMIC_LEVEL_ORDER.map((level) => {
    const assessed = Math.round(PAST_LEVEL_BASE[level] * (0.9 + random() * 0.1));
    return { level, ...outcomeOf(assessed, Math.round((assessed * (83 + Math.round(random() * 13))) / 100)) };
  });
  const general = byLevel[0].assessed + byLevel[1].assessed;
  const upper = byLevel[2].assessed + byLevel[3].assessed;
  const departments = collegeState.departments.filter((dept) => dept.status === 'Active');
  const weights = departments.map((dept) => ({ dept, weight: { CS: 241, IS: 263, IT: 186, AI: 172 }[dept.code] ?? 150 }));
  const weightSum = weights.reduce((sum, item) => sum + item.weight, 0);
  let left = upper;
  const deptRows = weights.map(({ dept, weight }, index) => {
    const assessed = index === weights.length - 1 ? left : Math.round((weight / weightSum) * upper);
    left -= assessed;
    return { departmentID: dept.departmentID as number | null, departmentName: dept.name as string | null, ...outcomeOf(assessed, Math.round((assessed * (84 + Math.round(random() * 12))) / 100)) };
  });
  const generalPassed = byLevel[0].passed + byLevel[1].passed;
  const failing = collegeState.courses
    .slice(0, 14)
    .map((course) => ({ courseID: course.courseID, courseCode: course.code, courseName: course.name, level: course.level, failureRate: Math.round(8 + random() * 30) }))
    .sort((a, b) => b.failureRate - a.failureRate || a.courseCode.localeCompare(b.courseCode))
    .slice(0, 10);
  return {
    term: { ...term },
    assessedTotal: general + upper,
    byDivision: [{ departmentID: null, departmentName: null, ...outcomeOf(general, generalPassed) }, ...deptRows],
    byLevel,
    topFailureCourses: failing,
  };
}

function currentStatistics(): CollegeStatistics {
  const results: { enrollment: MockEnrollment; passed: boolean; offering: MockOffering }[] = [];
  for (const offering of sortedOfferings()) {
    const status = offeringResultStatus(offering);
    if (status !== 'Approved' && status !== 'Published') continue;
    for (const row of resultRows(offering)) if (row.total !== null) results.push({ enrollment: row.enrollment, passed: row.passed === true, offering });
  }
  const sum = (list: typeof results) => outcomeOf(list.length, list.filter((item) => item.passed).length);
  const departments = collegeState.departments.filter((dept) => dept.status === 'Active' || results.some((item) => item.enrollment.departmentID === dept.departmentID));
  const failing = sortedOfferings()
    .map((offering) => {
      const list = results.filter((item) => item.offering === offering);
      const course = courseOf(offering.code)!;
      const failed = list.filter((item) => !item.passed).length;
      return { failed, row: { courseID: course.courseID, courseCode: course.code, courseName: course.name, level: course.level, failureRate: rate(failed, list.length) } };
    })
    .filter((item) => item.failed > 0)
    .map((item) => item.row)
    .sort((a, b) => b.failureRate - a.failureRate || a.courseCode.localeCompare(b.courseCode))
    .slice(0, 10);
  return {
    term: { ...CURRENT },
    assessedTotal: results.length,
    byDivision: [
      { departmentID: null, departmentName: null, ...sum(results.filter((item) => item.enrollment.departmentID === null)) },
      ...departments.map((dept) => ({ departmentID: dept.departmentID as number | null, departmentName: dept.name as string | null, ...sum(results.filter((item) => item.enrollment.departmentID === dept.departmentID)) })),
    ],
    byLevel: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, ...sum(results.filter((item) => item.enrollment.level === level)) })),
    topFailureCourses: failing,
  };
}

export function mockStatistics(termID: string): MockResult {
  const withResults = mockTermLookup(true);
  if (!termID) {
    const latest = withResults[0];
    if (!latest) return fail(404, 'not_found', 'No term has published results yet.');
    return ok(latest.isCurrent ? currentStatistics() : pastStatistics(PAST_TERMS.find((term) => term.termID === latest.termID)!));
  }
  const term = withResults.find((item) => String(item.termID) === termID);
  if (!term) return fail(404, 'not_found', 'Term not found.');
  return ok(term.isCurrent ? currentStatistics() : pastStatistics(PAST_TERMS.find((item) => item.termID === term.termID)!));
}

export const mockCollegeExamsResultsHandlers: MockHandler[] = [
  { method: 'GET', urlPattern: /^\/college\/exams$/, handle: (request) => asCollegeAdmin(request, () => listExams(request)) },
  { method: 'POST', urlPattern: /^\/college\/exams\/seats$/, handle: (request) => asCollegeAdmin(request, (user) => assignSeats(user, request)) },
  { method: 'POST', urlPattern: /^\/college\/exams\/publish$/, handle: (request) => asCollegeAdmin(request, (user) => publishExams(user, request)) },
  { method: 'POST', urlPattern: /^\/college\/exams$/, handle: (request) => asCollegeAdmin(request, (user) => createExam(user, request.body)) },
  { method: 'PUT', urlPattern: /^\/college\/exams\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateExam(user, id, request.body)) },
  { method: 'GET', urlPattern: /^\/college\/lookups\/offerings$/, handle: (request) => asCollegeAdmin(request, () => ok(offeringLookup())) },
  { method: 'GET', urlPattern: /^\/college\/results$/, handle: (request) => asCollegeAdmin(request, () => ok(mockCollegeResults(query(request, 'level'), query(request, 'status')))) },
  {
    method: 'GET',
    urlPattern: /^\/college\/results\/([^/]+)$/,
    handle: (request, [id]) => asCollegeAdmin(request, () => {
      const offering = findOffering(id);
      return offering ? ok(mockResultDetail(offering)) : notFound();
    }),
  },
  { method: 'POST', urlPattern: /^\/college\/results\/([^/]+)\/approve$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => resultAction(user, id, 'approve', request.body)) },
  { method: 'POST', urlPattern: /^\/college\/results\/([^/]+)\/return$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => resultAction(user, id, 'return', request.body)) },
  { method: 'POST', urlPattern: /^\/college\/results\/([^/]+)\/publish$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => resultAction(user, id, 'publish', request.body)) },
  { method: 'POST', urlPattern: /^\/college\/results\/([^/]+)\/corrections$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => correctMarks(user, id, request.body)) },
  { method: 'GET', urlPattern: /^\/college\/statistics$/, handle: (request) => asCollegeAdmin(request, () => mockStatistics(query(request, 'termID'))) },
  { method: 'GET', urlPattern: /^\/lookups\/terms$/, handle: (request) => (mockUserFromRequest(request) ? ok(mockTermLookup(query(request, 'withResults') === 'true')) : unauthorized()) },
];
