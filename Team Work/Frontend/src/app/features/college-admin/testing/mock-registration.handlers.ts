import {
  AcademicLevel,
  ActivityType,
  AdvisorDecision,
  AvailableCourse,
  CourseGroup,
  CurrentUser,
  RegistrationForm,
  RegistrationStatus,
  RegistrationView,
  WeekDay,
} from '../../../models';
import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import { MOCK_CREDIT_LOAD, MOCK_PERMISSION_DEFAULTS, MOCK_STUDENT_ACCOUNTS, MOCK_STUDENT_DEFAULT, MOCK_USERS, MOCK_COLLEGES, MockStudentRecord } from './mock-data';
import { fail, MockHandler, MockResult, ok, permissionDisabled } from './mock-http';
import { PASS_MARK } from './mock-results-calc';
import { mockCumulativeGPA, mockEarlierAttempts } from './mock-results-data';

export const MOCK_REGISTRATION_STATUS = 'Open' as RegistrationStatus;
const OPENS_AT = '2026-10-04';
const CLOSES_AT = '2026-10-20';

export const MOCK_NO_PERIOD_IDS: readonly string[] = ['ST-2025-0207'];

function periodOf(loginID: string): { status: RegistrationStatus; opensAt: string | null; closesAt: string | null } {
  if (MOCK_NO_PERIOD_IDS.includes(loginID)) return { status: 'Closed', opensAt: null, closesAt: null };
  return { status: MOCK_REGISTRATION_STATUS, opensAt: OPENS_AT, closesAt: CLOSES_AT };
}

export const MOCK_DRAFT_LEVELS = new Set<AcademicLevel>(['Senior']);

export const MOCK_COURSES_WITH_RECORDS: readonly string[] = ['IS 320'];
export const MOCK_REMOVE_REFUSED_MESSAGE = 'This course already has attendance or exam records and cannot be removed.';

export const MOCK_ADVISOR_ANSWER: { answer: { decision: AdvisorDecision; note: string | null } | null } = { answer: null };
const ANSWERED_SAVED_AT = '2026-10-12T09:14:00Z';
const ANSWERED_DECIDED_AT = '2026-10-13T11:00:00Z';

const BAND_LABELS = ['GPA below 2.00', 'GPA 2.00–2.99', 'GPA 3.00 and above'];
function bands(): { minGpa: number; maxGpa: number; max: number; label: string }[] {
  return MOCK_CREDIT_LOAD.map((rule, index) => ({ minGpa: rule.minGpa, maxGpa: rule.maxGpa, max: rule.maxCreditHours, label: BAND_LABELS[index] }));
}

export const HEADS: Record<string, string> = {
  'Computer Science': 'Dr. Rania El-Sayed',
  'Information Systems': 'Dr. Amr Nassar',
  'Information Technology': 'Dr. Nader Adel',
  'Artificial Intelligence': 'Dr. Nabil Farouk',
};

type GroupSpec = [number, WeekDay, string, string, string, number];
interface CourseSpec {
  offeringID: number;
  code: string;
  name: string;
  credits: number;
  level: AcademicLevel;
  activity: ActivityType;
  lecture: [WeekDay, string, string, string];
  groups: GroupSpec[];
}

const COURSES: readonly CourseSpec[] = [
  { offeringID: 301, code: 'IS 301', name: 'Database Systems', credits: 3, level: 'Junior', activity: 'Section', lecture: ['Sun', '09:00', 'CS-204', 'Dr. Amr Nassar'], groups: [[1, 'Tue', '13:00', 'CS-220', 'Eng. Nour Ashraf', 0], [2, 'Thu', '13:00', 'CS-221', 'Eng. Nour Ashraf', 7]] },
  { offeringID: 315, code: 'CS 315', name: 'Operating Systems', credits: 3, level: 'Junior', activity: 'Lab', lecture: ['Mon', '09:00', 'CS-118', 'Dr. Amr Nassar'], groups: [[1, 'Tue', '13:00', 'CS-Lab 2', 'Eng. Karim Fathy', 18], [2, 'Thu', '13:00', 'CS-Lab 1', 'Eng. Karim Fathy', 0]] },
  { offeringID: 320, code: 'IS 320', name: 'Systems Analysis & Design', credits: 3, level: 'Junior', activity: 'Section', lecture: ['Tue', '09:00', 'CS-106', 'Dr. Amr Nassar'], groups: [[1, 'Sat', '13:00', 'CS-220', 'Eng. Mai Samir', 14], [2, 'Mon', '13:00', 'CS-221', 'Eng. Mai Samir', 22]] },
  { offeringID: 220, code: 'AI 220', name: 'Applied Machine Learning', credits: 3, level: 'Junior', activity: 'Lab', lecture: ['Wed', '09:00', 'CS-211', 'Dr. Nabil Farouk'], groups: [[1, 'Thu', '13:00', 'CS-Lab 2', 'Eng. Salma Adly', 3], [2, 'Tue', '15:00', 'CS-Lab 1', 'Eng. Salma Adly', 19]] },
  { offeringID: 330, code: 'IS 330', name: 'Business Intelligence', credits: 3, level: 'Junior', activity: 'Section', lecture: ['Thu', '09:00', 'CS-206', 'Dr. Laila Mostafa'], groups: [[1, 'Wed', '13:00', 'CS-220', 'Eng. Mai Samir', 16], [2, 'Tue', '15:00', 'CS-221', 'Eng. Mai Samir', 12]] },
  { offeringID: 340, code: 'CS 340', name: 'Computer Networks', credits: 3, level: 'Junior', activity: 'Lab', lecture: ['Sat', '09:00', 'CS-112', 'Dr. Nader Adel'], groups: [[1, 'Sun', '13:00', 'CS-Lab 2', 'Eng. Ahmed Fekry', 16], [2, 'Wed', '15:00', 'CS-Lab 1', 'Eng. Ahmed Fekry', 11]] },
  { offeringID: 221, code: 'MTH 220', name: 'Linear Algebra', credits: 3, level: 'Sophomore', activity: 'Section', lecture: ['Mon', '15:00', 'CS-205', 'Dr. Rania El-Sayed'], groups: [[1, 'Thu', '13:00', 'CS-220', 'Eng. Omar Reda', 10], [2, 'Sun', '15:00', 'CS-221', 'Eng. Omar Reda', 8]] },
  { offeringID: 201, code: 'STA 201', name: 'Applied Statistics', credits: 3, level: 'Sophomore', activity: 'None', lecture: ['Tue', '12:00', 'CS-106', 'Dr. Dalia Kamel'], groups: [] },
  { offeringID: 240, code: 'CS 240', name: 'Object-Oriented Programming', credits: 3, level: 'Sophomore', activity: 'Lab', lecture: ['Sun', '09:00', 'CS-118', 'Dr. Mona Fathi'], groups: [[1, 'Tue', '09:00', 'CS-Lab 1', 'Eng. Karim Fathy', 20]] },
  { offeringID: 215, code: 'IS 215', name: 'File Organization', credits: 3, level: 'Sophomore', activity: 'Lab', lecture: ['Mon', '12:00', 'CS-112', 'Dr. Amr Nassar'], groups: [[1, 'Wed', '09:00', 'CS-Lab 3', 'Eng. Omar Reda', 24], [2, 'Wed', '11:00', 'CS-Lab 3', 'Eng. Omar Reda', 24]] },
  { offeringID: 101, code: 'CS 101', name: 'Introduction to Computing', credits: 3, level: 'Freshman', activity: 'Lab', lecture: ['Sat', '09:00', 'Main Hall 1', 'Dr. Hossam Ezz'], groups: [[1, 'Mon', '09:00', 'CS-Lab 3', 'Eng. Ahmed Fekry', 30]] },
  { offeringID: 102, code: 'MTH 101', name: 'Calculus I', credits: 3, level: 'Freshman', activity: 'None', lecture: ['Sun', '10:00', 'Main Hall 1', 'Dr. Hala Sami'], groups: [] },
  { offeringID: 110, code: 'IS 110', name: 'Introduction to Information Systems', credits: 3, level: 'Freshman', activity: 'Section', lecture: ['Tue', '09:00', 'Main Hall 2', 'Dr. Yasmine Fouad'], groups: [[1, 'Wed', '10:00', 'CS-220', 'Eng. Nour Ashraf', 28]] },
];

interface StudentPlan {
  codes: string[];
  failed: Record<string, number>;
  registered: Record<string, number | null>;
}

const JUNIOR_IS_PLAN: StudentPlan = {
  codes: ['IS 301', 'CS 315', 'IS 320', 'AI 220', 'IS 330', 'CS 340', 'MTH 220', 'STA 201'],
  failed: { 'MTH 220': 1 },
  registered: { 'IS 301': 2, 'CS 315': 1, 'IS 320': 1 },
};

const PLANS: Record<string, StudentPlan> = {
  'ST-2021-0966': { codes: ['CS 315', 'CS 340', 'MTH 220'], failed: { 'MTH 220': 1 }, registered: { 'CS 315': 1, 'CS 340': 1 } },
  'ST-2026-0113': { codes: ['CS 101', 'MTH 101', 'IS 110'], failed: {}, registered: { 'CS 101': 1, 'MTH 101': null, 'IS 110': 1 } },
  'ST-2025-0207': { codes: ['MTH 220', 'STA 201', 'CS 240', 'IS 215'], failed: {}, registered: {} },
};

interface Enrollment {
  enrollmentID: number;
  offeringID: number;
  groupID: number | null;
}
interface StudentState {
  enrollments: Enrollment[];
  savedAt: string | null;
  decision: AdvisorDecision | null;
  advisorNote: string | null;
  decidedAt: string | null;
}

let nextEnrollmentID = 1;
const states = new Map<string, StudentState>();
const seatChanges = new Map<number, number>();

export function resetMockRegistration(): void {
  states.clear();
  seatChanges.clear();
  nextEnrollmentID = 1;
}

const groupIdOf = (offeringID: number, groupNumber: number) => offeringID * 10 + groupNumber;
const end = (start: string, hours: number) => `${String(Number(start.slice(0, 2)) + hours).padStart(2, '0')}${start.slice(2)}:00`;
const time = (value: string) => `${value}:00`;

export function startingRegisteredCodes(loginID: string): string[] {
  return Object.keys(planOf(loginID).registered);
}

function planOf(loginID: string): StudentPlan {
  return PLANS[loginID] ?? JUNIOR_IS_PLAN;
}

export function recordOf(loginID: string): MockStudentRecord {
  return { ...MOCK_STUDENT_DEFAULT, ...MOCK_STUDENT_ACCOUNTS[loginID] };
}

export const GPA_BAND_CHANGE_HELD = ['ST-2022-0356'];

export function registrationGpa(loginID: string): number | null {
  const own = recordOf(loginID).cumulativeGPA;
  if (GPA_BAND_CHANGE_HELD.includes(loginID)) return own;
  return mockCumulativeGPA(loginID) ?? own;
}

function specOf(offeringID: number): CourseSpec | undefined {
  return COURSES.find((course) => course.offeringID === offeringID);
}

function stateOf(loginID: string): StudentState {
  let state = states.get(loginID);
  if (!state) {
    const registered = planOf(loginID).registered;
    const answer = MOCK_ADVISOR_ANSWER.answer;
    state = {
      enrollments: Object.entries(registered).map(([code, group]) => {
        const spec = COURSES.find((course) => course.code === code)!;
        return { enrollmentID: nextEnrollmentID++, offeringID: spec.offeringID, groupID: group === null ? null : groupIdOf(spec.offeringID, group) };
      }),
      savedAt: answer ? ANSWERED_SAVED_AT : null,
      decision: answer?.decision ?? null,
      advisorNote: answer?.note ?? null,
      decidedAt: answer && answer.decision !== 'AwaitingSignature' ? ANSWERED_DECIDED_AT : null,
    };
    states.set(loginID, state);
  }
  return state;
}

function groupsOf(spec: CourseSpec): CourseGroup[] {
  return spec.groups.map(([number, day, start, room, ta, seats]) => {
    const groupID = groupIdOf(spec.offeringID, number);
    return {
      groupID,
      groupNumber: number,
      groupType: spec.activity === 'Lab' ? 'Lab' : 'Section',
      day,
      startTime: time(start),
      endTime: end(start, 2),
      roomCode: room,
      taName: ta,
      seatsLeft: seats - (seatChanges.get(groupID) ?? 0),
    };
  });
}

function courseOf(spec: CourseSpec, plan: StudentPlan, state: StudentState): AvailableCourse {
  const enrollment = state.enrollments.find((item) => item.offeringID === spec.offeringID);
  const [day, start, room, instructor] = spec.lecture;
  return {
    offeringID: spec.offeringID,
    courseCode: spec.code,
    courseName: spec.name,
    creditHours: spec.credits,
    level: spec.level,
    activityType: spec.activity,
    lecture: { day, startTime: time(start), endTime: end(start, spec.credits), roomCode: room, instructorName: instructor },
    groups: groupsOf(spec),
    timesFailed: plan.failed[spec.code] ?? 0,
    isRegistered: !!enrollment,
    enrollmentID: enrollment?.enrollmentID ?? null,
  };
}

export function creditLimit(gpa: number | null): { max: number; bandLabel: string } {
  const all = bands();
  if (gpa === null) return { max: all[1].max, bandLabel: all[1].label };
  const band = all.find((item) => gpa >= item.minGpa && gpa <= item.maxGpa) ?? all[all.length - 1];
  return { max: band.max, bandLabel: band.label };
}

function totalHours(state: StudentState): number {
  return state.enrollments.reduce((sum, item) => sum + (specOf(item.offeringID)?.credits ?? 0), 0);
}

export function mayTakeAgain(attempts: readonly { published: boolean; totalScore: number }[]): boolean {
  return attempts.every((attempt) => attempt.published && attempt.totalScore < PASS_MARK);
}

function availableSpecs(loginID: string, state: StudentState): CourseSpec[] {
  const registered = new Set(state.enrollments.map((item) => item.offeringID));
  return planOf(loginID)
    .codes.map((code) => COURSES.find((course) => course.code === code)!)
    .filter((spec) => registered.has(spec.offeringID) || (!MOCK_DRAFT_LEVELS.has(spec.level) && mayTakeAgain(mockEarlierAttempts(loginID, spec.code))));
}

export function mockRegistrationView(user: CurrentUser): RegistrationView {
  const plan = planOf(user.loginID);
  const state = stateOf(user.loginID);
  const record = recordOf(user.loginID);
  return {
    ...periodOf(user.loginID),
    creditLimit: creditLimit(registrationGpa(user.loginID)),
    cumulativeGPA: registrationGpa(user.loginID),
    level: record.level,
    totalRegisteredHours: totalHours(state),
    registered: state.enrollments.map((item) => {
      const spec = specOf(item.offeringID)!;
      const group = groupsOf(spec).find((entry) => entry.groupID === item.groupID);
      return {
        enrollmentID: item.enrollmentID,
        offeringID: item.offeringID,
        courseCode: spec.code,
        courseName: spec.name,
        creditHours: spec.credits,
        groupID: group?.groupID ?? null,
        groupNumber: group?.groupNumber ?? null,
        groupType: group?.groupType ?? null,
      };
    }),
    available: availableSpecs(user.loginID, state).map((spec) => courseOf(spec, plan, state)),
    student: { loginID: user.loginID, nameEn: user.nameEn, departmentName: record.departmentName },
    advisor: record.advisorName ? { name: record.advisorName } : null,
  };
}

function meetingsOf(spec: CourseSpec, groupID: number | null): { day: WeekDay; from: string; to: string }[] {
  const [day, start] = spec.lecture;
  const list = [{ day, from: time(start), to: end(start, spec.credits) }];
  const group = groupsOf(spec).find((item) => item.groupID === groupID);
  if (group) list.push({ day: group.day, from: group.startTime, to: group.endTime });
  return list;
}

function timeConflict(state: StudentState, spec: CourseSpec, groupID: number | null, skipOfferingID?: number): MockResult | null {
  const mine = meetingsOf(spec, groupID);
  for (const enrollment of state.enrollments) {
    if (enrollment.offeringID === skipOfferingID) continue;
    const other = specOf(enrollment.offeringID)!;
    for (const a of mine) {
      for (const b of meetingsOf(other, enrollment.groupID)) {
        if (a.day !== b.day || !(a.from < b.to && b.from < a.to)) continue;
        return {
          status: 409,
          body: {
            code: 'time_conflict',
            message: `${spec.code} overlaps ${other.code}.`,
            conflicts: [{ type: 'time', first: spec.code, second: other.code, day: a.day, from: a.from > b.from ? a.from : b.from, to: a.to < b.to ? a.to : b.to }],
          },
        };
      }
    }
  }
  return null;
}

function closedOrOff(user: CurrentUser): MockResult | null {
  if (!MOCK_PERMISSION_DEFAULTS['student.registerCourses']) return permissionDisabled();
  if (periodOf(user.loginID).status !== 'Open') return fail(403, 'registration_closed', 'Registration is closed.');
  return null;
}

function overLimit(user: CurrentUser, current: number, course: number): MockResult | null {
  const max = creditLimit(registrationGpa(user.loginID)).max;
  if (current + course <= max) return null;
  return { status: 409, body: { code: 'credit_limit_exceeded', message: `Your maximum is ${max} credit hours per term.`, currentHours: current, courseHours: course, maxHours: max } };
}

function takeSeat(groupID: number | null, change: number): void {
  if (groupID !== null) seatChanges.set(groupID, (seatChanges.get(groupID) ?? 0) + change);
}

function addEnrollment(user: CurrentUser, body: unknown): MockResult {
  const blocked = closedOrOff(user);
  if (blocked) return blocked;
  const input = (body ?? {}) as { offeringID?: unknown; groupID?: unknown };
  const spec = specOf(Number(input.offeringID));
  if (!spec) return fail(400, 'validation_error', 'This course cannot be registered.', { offeringID: 'Unknown course.' });
  const state = stateOf(user.loginID);
  if (state.enrollments.some((item) => item.offeringID === spec.offeringID)) return fail(409, 'already_registered', 'This course is already registered.');
  if (!availableSpecs(user.loginID, state).includes(spec)) return fail(400, 'validation_error', 'This course is not available to you.', { offeringID: 'This course is not available to you.' });
  const groups = groupsOf(spec);
  const groupID = input.groupID === undefined || input.groupID === null ? null : Number(input.groupID);
  const group = groups.find((item) => item.groupID === groupID);
  if (groups.length && !group) return fail(400, 'validation_error', 'Choose a group of this course.', { groupID: 'Choose a group of this course.' });
  if (!groups.length && groupID !== null) return fail(400, 'validation_error', 'This course has no groups.', { groupID: 'This course has no groups.' });
  const limit = overLimit(user, totalHours(state), spec.credits);
  if (limit) return limit;
  const conflict = timeConflict(state, spec, groupID);
  if (conflict) return conflict;
  if (group && group.seatsLeft <= 0) return fail(409, 'group_full', 'This group is full. Choose another group.');
  const enrollmentID = nextEnrollmentID++;
  state.enrollments.push({ enrollmentID, offeringID: spec.offeringID, groupID });
  takeSeat(groupID, 1);
  return ok({ enrollmentID }, 201);
}

function removeEnrollment(user: CurrentUser, enrollmentID: number): MockResult {
  const blocked = closedOrOff(user);
  if (blocked) return blocked;
  const state = stateOf(user.loginID);
  const index = state.enrollments.findIndex((item) => item.enrollmentID === enrollmentID);
  if (index < 0) return fail(404, 'not_found', 'Enrollment not found.');
  if (MOCK_COURSES_WITH_RECORDS.includes(specOf(state.enrollments[index].offeringID)!.code)) return fail(409, 'conflict', MOCK_REMOVE_REFUSED_MESSAGE);
  takeSeat(state.enrollments[index].groupID, -1);
  state.enrollments.splice(index, 1);
  return ok(null, 204);
}

function changeGroup(user: CurrentUser, enrollmentID: number, body: unknown): MockResult {
  const blocked = closedOrOff(user);
  if (blocked) return blocked;
  const state = stateOf(user.loginID);
  const enrollment = state.enrollments.find((item) => item.enrollmentID === enrollmentID);
  if (!enrollment) return fail(404, 'not_found', 'Enrollment not found.');
  const spec = specOf(enrollment.offeringID)!;
  const groupID = Number((body as { groupID?: unknown } | null)?.groupID);
  const group = groupsOf(spec).find((item) => item.groupID === groupID);
  if (!group) return fail(400, 'validation_error', 'Choose a group of this course.', { groupID: 'Choose a group of this course.' });
  if (group.groupID === enrollment.groupID) return ok(null);
  if (group.seatsLeft <= 0) return fail(409, 'group_full', 'This group is full. Choose another group.');
  const conflict = timeConflict(state, spec, groupID, spec.offeringID);
  if (conflict) return conflict;
  takeSeat(enrollment.groupID, -1);
  takeSeat(groupID, 1);
  enrollment.groupID = groupID;
  return ok(null);
}

function save(user: CurrentUser): MockResult {
  const blocked = closedOrOff(user);
  if (blocked) return blocked;
  const state = stateOf(user.loginID);
  const limit = overLimit(user, totalHours(state), 0);
  if (limit) return limit;
  state.savedAt = new Date().toISOString();
  state.decision = 'AwaitingSignature';
  state.advisorNote = null;
  state.decidedAt = null;
  return ok({ savedAt: state.savedAt, decision: state.decision });
}

export function advisorEmail(name: string): string {
  const words = name.replace(/^Dr\.\s*/, '').toLowerCase().split(/\s+/);
  return `${words[0]}.${words[words.length - 1]}@hurghada.edu`;
}

export function mockRegistrationForm(user: CurrentUser): RegistrationForm {
  const state = stateOf(user.loginID);
  const record = recordOf(user.loginID);
  const known = MOCK_USERS.find((item) => item.loginID === user.loginID);
  return {
    student: {
      studentID: known?.personID ?? user.personID,
      loginID: user.loginID,
      nameEn: user.nameEn,
      level: record.level,
      collegeNameEn: MOCK_COLLEGES.find((college) => college.collegeCode === user.collegeCode)?.nameEn ?? MOCK_COLLEGES[0].nameEn,
      departmentName: record.departmentName,
      headOfDepartmentName: record.departmentName ? (HEADS[record.departmentName] ?? null) : null,
    },
    advisor: record.advisorName ? { name: record.advisorName, email: advisorEmail(record.advisorName) } : null,
    cumulativeGPA: registrationGpa(user.loginID),
    allowedHours: creditLimit(registrationGpa(user.loginID)).max,
    registeredHours: totalHours(state),
    courses: state.enrollments.map((item) => {
      const spec = specOf(item.offeringID)!;
      const [day, start] = spec.lecture;
      const group = groupsOf(spec).find((entry) => entry.groupID === item.groupID);
      return {
        courseCode: spec.code,
        courseName: spec.name,
        creditHours: spec.credits,
        lecture: { day, startTime: time(start), endTime: end(start, spec.credits) },
        group: group ? { groupNumber: group.groupNumber, groupType: group.groupType, day: group.day, startTime: group.startTime, endTime: group.endTime } : null,
      };
    }),
    decision: state.decision,
    advisorNote: state.advisorNote,
    savedAt: state.savedAt,
    decidedAt: state.decidedAt,
  };
}

export function asStudent(request: Parameters<MockHandler['handle']>[0], run: (user: CurrentUser) => MockResult): MockResult {
  const user = mockUserFromRequest(request);
  if (!user) return unauthorized();
  return user.role === 'Student' ? run(user) : fail(403, 'forbidden', 'Students only.');
}

export const mockRegistrationHandlers: MockHandler[] = [
  { method: 'GET', urlPattern: /^\/student\/registration$/, handle: (request) => asStudent(request, (user) => ok(mockRegistrationView(user))) },
  { method: 'POST', urlPattern: /^\/student\/registration\/enrollments$/, handle: (request) => asStudent(request, (user) => addEnrollment(user, request.body)) },
  { method: 'DELETE', urlPattern: /^\/student\/registration\/enrollments\/(\d+)$/, handle: (request, [id]) => asStudent(request, (user) => removeEnrollment(user, Number(id))) },
  { method: 'PUT', urlPattern: /^\/student\/registration\/enrollments\/(\d+)\/group$/, handle: (request, [id]) => asStudent(request, (user) => changeGroup(user, Number(id), request.body)) },
  { method: 'POST', urlPattern: /^\/student\/registration\/save$/, handle: (request) => asStudent(request, (user) => save(user)) },
  { method: 'GET', urlPattern: /^\/student\/registration-form$/, handle: (request) => asStudent(request, (user) => ok(mockRegistrationForm(user))) },
];

export interface MockRegisteredCourse {
  offeringID: number;
  code: string;
  name: string;
  credits: number;
  activity: ActivityType;
  lecture: { day: WeekDay; startTime: string; endTime: string; roomCode: string; instructorName: string };
  group: CourseGroup | null;
}

export function mockRegisteredCourses(loginID: string): MockRegisteredCourse[] {
  return stateOf(loginID).enrollments.map((item) => {
    const spec = specOf(item.offeringID)!;
    const [day, start, room, instructor] = spec.lecture;
    return {
      offeringID: spec.offeringID,
      code: spec.code,
      name: spec.name,
      credits: spec.credits,
      activity: spec.activity,
      lecture: { day, startTime: time(start), endTime: end(start, spec.credits), roomCode: room, instructorName: instructor },
      group: groupsOf(spec).find((entry) => entry.groupID === item.groupID) ?? null,
    };
  });
}

export function mockScheduledCourses(loginID: string): MockRegisteredCourse[] {
  return mockRegisteredCourses(loginID).filter((course) => !MOCK_DRAFT_LEVELS.has(specOf(course.offeringID)!.level));
}

export function mockRegistrationSavedAt(loginID: string): string | null {
  return stateOf(loginID).savedAt;
}
