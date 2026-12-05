import { AcademicLevel, AttendanceLevel, AttendanceStatus, ClassSession, GroupType, SessionState, WeekDay } from '../../../models';
import { MOCK_GRADE_KEYS, MockGradeKey, MockLimits, MockMarks, isDeprived, limitsOf, missingOf } from './mock-grading';
import { levelOf } from './mock-schedule-attendance.handlers';

export interface TeachingGroup {
  groupID: number;
  groupNumber: number;
  day: WeekDay;
  start: string;
  end: string;
  roomCode: string;
  assistant: string;
}

export interface TeachingCourse {
  offeringID: number;
  code: string;
  name: string;
  credits: number;
  level: AcademicLevel;
  departmentName: string | null;
  lecture: { day: WeekDay; start: string; end: string; roomCode: string };
  groupType: GroupType | null;
  groups: TeachingGroup[];
}

const plus = (time: string, hours: number) => {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + hours * 60;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

function course(offeringID: number, code: string, name: string, credits: number, level: AcademicLevel, departmentName: string, lecture: [WeekDay, string, string], groupType: GroupType, groups: [WeekDay, string, string, string][]): TeachingCourse {
  return {
    offeringID, code, name, credits, level, departmentName,
    lecture: { day: lecture[0], start: lecture[1], end: plus(lecture[1], credits), roomCode: lecture[2] },
    groupType,
    groups: groups.map(([day, start, roomCode, assistant], index) => ({ groupID: offeringID * 10 + index + 1, groupNumber: index + 1, day, start, end: plus(start, 2), roomCode, assistant })),
  };
}

export const TEACHING_COURSES: readonly TeachingCourse[] = [
  course(301, 'IS 301', 'Database Systems', 3, 'Junior', 'Information Systems', ['Sun', '09:00', 'CS-204'], 'Section', [['Tue', '13:00', 'CS-220', 'Eng. Nour Ashraf'], ['Thu', '13:00', 'CS-221', 'Eng. Nour Ashraf']]),
  course(315, 'CS 315', 'Operating Systems', 3, 'Junior', 'Computer Science · Information Systems', ['Mon', '09:00', 'CS-118'], 'Lab', [['Tue', '13:00', 'CS-Lab 2', 'Eng. Karim Fathy'], ['Thu', '13:00', 'CS-Lab 1', 'Eng. Karim Fathy']]),
  course(320, 'IS 320', 'Systems Analysis & Design', 3, 'Junior', 'Information Systems', ['Tue', '09:00', 'CS-106'], 'Section', [['Sat', '13:00', 'CS-220', 'Eng. Mai Samir'], ['Mon', '15:00', 'CS-221', 'Eng. Mai Samir']]),
  course(215, 'IS 215', 'File Organization', 3, 'Sophomore', 'Information Systems', ['Mon', '12:00', 'CS-112'], 'Lab', [['Wed', '09:00', 'CS-Lab 3', 'Eng. Omar Reda'], ['Wed', '11:00', 'CS-Lab 3', 'Eng. Omar Reda']]),
  course(410, 'IS 410', 'Data Warehousing', 2, 'Senior', 'Information Systems', ['Wed', '13:00', 'CS-204'], 'Section', [['Thu', '10:00', 'CS-220', 'Eng. Nour Ashraf']]),
];

export function teachingCourse(offeringID: number): TeachingCourse | undefined {
  return TEACHING_COURSES.find((item) => item.offeringID === offeringID);
}

const NAMES: readonly [string, string][] = [
  ['ST-2021-0842', 'Mariam Khaled Hassan'], ['ST-2021-0721', 'Salma Younis Maged'], ['ST-2021-0655', 'Ahmed Tarek Mansour'],
  ['ST-2021-0913', 'Nada Mohamed Fawzy'], ['ST-2021-0587', 'Youssef Ibrahim Saleh'], ['ST-2021-0770', 'Habiba Sherif Kamal'],
  ['ST-2021-0812', 'Mostafa Gamal Ali'], ['ST-2021-0698', 'Rana Essam Abdelaziz'], ['ST-2021-0934', 'Karim Hossam Lotfy'],
  ['ST-2021-0623', 'Laila Ashraf Nabil'], ['ST-2021-0741', 'Ziad Walid Fahmy'], ['ST-2021-0859', 'Farida Amr Zaki'],
  ['ST-2021-0602', 'Hassan Magdy Shawky'], ['ST-2021-0888', 'Menna Hany Rashad'], ['ST-2021-0715', 'Seif Ayman Soliman'],
  ['ST-2021-0796', 'Jana Tamer Elsayed'], ['ST-2022-1027', 'Omar Adel Fouad'], ['ST-2022-1141', 'Malak Osama Helmy'],
  ['ST-2022-1088', 'Adham Sameh Nour'], ['ST-2022-1193', 'Yara Mahmoud Abbas'], ['ST-2022-1066', 'Mohamed Reda Galal'],
  ['ST-2022-1210', 'Hana Emad Sabry'], ['ST-2022-1035', 'Ali Wael Farouk'], ['ST-2022-1157', 'Nour Khaled Ezzat'],
  ['ST-2020-0418', 'Youssef Hany Nabil'], ['ST-2020-0452', 'Dina Samy Morsy'], ['ST-2020-0397', 'Tarek Fady Aziz'],
  ['ST-2020-0476', 'Mariam Adel Shokry'], ['ST-2020-0431', 'Khaled Nabil Eid'], ['ST-2020-0409', 'Aya Mostafa Hegazy'],
];

const KNOWN_STUDENT_IDS: Record<string, number> = {
  'ST-2021-0842': 1, 'ST-2021-0721': 2, 'ST-2021-0655': 1001, 'ST-2021-0913': 1002, 'ST-2021-0587': 1003, 'ST-2021-0770': 1004,
  'ST-2021-0812': 1005, 'ST-2021-0698': 1006, 'ST-2022-1141': 1007, 'ST-2022-1088': 1008, 'ST-2022-1193': 1009, 'ST-2022-1066': 1010,
  'ST-2020-0452': 1011, 'ST-2020-0397': 1012, 'ST-2020-0476': 1013,
};

export function seeded(text: string): () => number {
  let seed = [...text].reduce((sum, ch) => Math.imul(sum ^ ch.charCodeAt(0), 2654435761) >>> 0, 2166136261);
  const next = () => {
    seed ^= seed << 13;
    seed >>>= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed >>>= 0;
    return seed / 4294967296;
  };
  next();
  next();
  return next;
}

export interface PoolStudent {
  studentID: number;
  loginID: string;
  nameEn: string;
  level: AcademicLevel;
  departmentName: string | null;
  cumulativeGPA: number;
}

const FIXED_GPA: Record<string, string> = { 'ST-2021-0842': '3.47', 'ST-2021-0721': '3.81', 'ST-2022-1027': '3.12', 'ST-2020-0418': '2.94' };

export const STUDENT_POOL: readonly PoolStudent[] = NAMES.map(([loginID, nameEn], index) => {
  const level: AcademicLevel = loginID.startsWith('ST-2022') ? 'Sophomore' : loginID.startsWith('ST-2020') ? 'Senior' : 'Junior';
  const random = seeded(loginID);
  const track = ['ST-2021-0842', 'ST-2021-0721'].includes(loginID) ? 'Information Systems' : loginID === 'ST-2022-1027' ? 'Computer Science' : random() > 0.3 ? 'Information Systems' : 'Computer Science';
  const gpa = FIXED_GPA[loginID] ?? (2.3 + random() * 1.6).toFixed(2);
  return {
    studentID: KNOWN_STUDENT_IDS[loginID] ?? 2000 + index,
    loginID,
    nameEn,
    level,
    departmentName: level === 'Sophomore' ? null : track,
    cumulativeGPA: Number(gpa),
  };
});

export interface RosterEntry {
  student: PoolStudent;
  enrollmentID: number;
  groupNumber: number | null;
}

export function teachingRoster(item: TeachingCourse): RosterEntry[] {
  const count = item.groups.length;
  return STUDENT_POOL.filter((student) => student.level === item.level).map((student, index) => ({
    student,
    enrollmentID: item.offeringID * 1000 + index + 1,
    groupNumber: count === 0 ? null : count === 1 ? 1 : student.loginID === 'ST-2021-0842' && item.code === 'IS 301' ? 2 : student.loginID === 'ST-2021-0842' ? 1 : (index % count) + 1,
  }));
}

const SESSION_COUNT = 8;
const CURRENT_NUMBER = 5;
const JS_DAY: Record<WeekDay, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Sat: 6 };

function isoOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function sessionIdOf(offeringID: number, groupNumber: number | null, number: number): number {
  return offeringID * 100 + (groupNumber ?? 0) * 10 + number;
}

export function parseSessionId(sessionID: number): { offeringID: number; groupNumber: number | null; sessionNumber: number } {
  const groupNumber = Math.floor((sessionID % 100) / 10);
  return { offeringID: Math.floor(sessionID / 100), groupNumber: groupNumber === 0 ? null : groupNumber, sessionNumber: sessionID % 10 };
}

export function teachingSessions(item: TeachingCourse, groupNumber: number | null, now: Date): ClassSession[] {
  const slot = groupNumber === null ? item.lecture : item.groups.find((group) => group.groupNumber === groupNumber);
  if (!slot) return [];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const back = (today.getDay() - JS_DAY[slot.day] + 7) % 7;
  const current = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
  return Array.from({ length: SESSION_COUNT }, (_, index) => {
    const number = index + 1;
    const date = new Date(current.getFullYear(), current.getMonth(), current.getDate() + (number - CURRENT_NUMBER) * 7);
    const state: SessionState = number < CURRENT_NUMBER ? 'Completed' : number === CURRENT_NUMBER ? 'Current' : 'Upcoming';
    return { sessionID: sessionIdOf(item.offeringID, groupNumber, number), sessionNumber: number, date: isoOf(date), state };
  });
}

function seedKey(item: TeachingCourse, groupNumber: number | null, number: number): string {
  return groupNumber === null ? `${item.code}-Lecture-1-${number}` : `${item.code}-${item.groupType}-${groupNumber}-${number}`;
}

export const MOCK_DEPRIVED_DEMO: Readonly<Record<string, string>> = { 'ST-2021-0587': 'IS 301' };

function recordedStatus(loginID: string, key: string): AttendanceStatus {
  const demo = MOCK_DEPRIVED_DEMO[loginID];
  if (demo && key.startsWith(`${demo}-`)) return 'Absent';
  const value = seeded(`${loginID}-${key}`)();
  return value < 0.1 ? 'Absent' : value < 0.17 ? 'Late' : 'Present';
}

const savedAttendance = new Map<number, Map<string, AttendanceStatus>>();

export function resetMockAttendance(): void {
  savedAttendance.clear();
}

export function saveSessionAttendance(sessionID: number, records: ReadonlyMap<string, AttendanceStatus>): void {
  savedAttendance.set(sessionID, new Map(records));
}

export function sessionStatus(item: TeachingCourse, session: ClassSession, groupNumber: number | null, loginID: string): AttendanceStatus | null {
  const saved = savedAttendance.get(session.sessionID)?.get(loginID);
  if (saved) return saved;
  return session.state === 'Completed' ? recordedStatus(loginID, seedKey(item, groupNumber, session.sessionNumber)) : null;
}

export function sessionRoster(item: TeachingCourse, groupNumber: number | null): RosterEntry[] {
  const roster = teachingRoster(item);
  return groupNumber === null ? roster : roster.filter((entry) => entry.groupNumber === groupNumber);
}

interface Tally {
  attended: number;
  recorded: number;
  absent: number;
}

function tally(item: TeachingCourse, groupNumber: number | null, entries: readonly RosterEntry[], now: Date, into: Tally): void {
  for (const session of teachingSessions(item, groupNumber, now)) {
    for (const entry of entries) {
      const status = sessionStatus(item, session, groupNumber, entry.student.loginID);
      if (!status) continue;
      into.recorded += 1;
      if (status !== 'Absent') into.attended += 1;
      else into.absent += 1;
    }
  }
}

const percentOf = ({ attended, recorded }: Tally) => (recorded ? Math.round((attended / recorded) * 100) : null);

export function studentAttendance(item: TeachingCourse, entry: RosterEntry, now: Date): { percent: number | null; status: AttendanceLevel | null; deprived: boolean } {
  const total: Tally = { attended: 0, recorded: 0, absent: 0 };
  tally(item, null, [entry], now, total);
  if (entry.groupNumber !== null) tally(item, entry.groupNumber, [entry], now, total);
  const percent = percentOf(total);
  const termSessions = SESSION_COUNT * (entry.groupNumber === null ? 1 : 2);
  return { percent, status: percent === null ? null : levelOf(percent), deprived: isDeprived(total.absent, termSessions) };
}

export function teachingDeprived(item: TeachingCourse, loginID: string, now = new Date()): boolean {
  const entry = teachingRoster(item).find((row) => row.student.loginID === loginID);
  return entry ? studentAttendance(item, entry, now).deprived : false;
}

export function courseAttendance(item: TeachingCourse, now: Date): number | null {
  const total: Tally = { attended: 0, recorded: 0, absent: 0 };
  const roster = teachingRoster(item);
  tally(item, null, roster, now, total);
  for (const group of item.groups) tally(item, group.groupNumber, roster.filter((entry) => entry.groupNumber === group.groupNumber), now, total);
  return percentOf(total);
}

export type MockGradebookStatus = 'Draft' | 'Submitted' | 'Approved' | 'Returned' | 'Published';
export const isEditableBook = (status: MockGradebookStatus) => status === 'Draft' || status === 'Returned';
export { MOCK_GRADE_KEYS };
export type { MockGradeKey, MockMarks };

export function teachingLimits(item: TeachingCourse): MockLimits {
  return limitsOf(item.code, item.groupType !== null && item.groups.length > 0);
}

const DEFAULT_STATUS: Record<string, MockGradebookStatus> = { 'IS 301': 'Draft', 'CS 315': 'Returned', 'IS 320': 'Submitted', 'IS 215': 'Draft', 'IS 410': 'Approved' };
const DEFAULT_RETURN_REASON: Record<string, string> = { 'CS 315': 'Please check the practical marks of group 2.' };

export interface MockGradebook {
  status: MockGradebookStatus;
  returnReason: string | null;
  marks: Map<string, MockMarks>;
}

export function seedGradebook(code: string, loginIDs: readonly string[], status: MockGradebookStatus, returnReason: string | null, limits: MockLimits): MockGradebook {
  const editable = isEditableBook(status);
  const marks = new Map<string, MockMarks>();
  loginIDs.forEach((loginID, index) => {
    const random = seeded(`${loginID}-${code}-grades`);
    const score = (max: number) => (max === 0 ? null : Math.max(0, Math.min(max, Math.round(max * (0.55 + random() * 0.45)))));
    const row: MockMarks = { attendance: score(limits.attendance), practical: score(limits.practical), midterm: null, oral: null, final: null };
    if (!editable || index % 4 !== 1) row.midterm = score(limits.midterm);
    if (!editable || index % 3 !== 0) row.oral = score(limits.oral);
    if (!editable) row.final = score(limits.final);
    marks.set(loginID, row);
  });
  return { status, returnReason, marks };
}

function defaultGradebook(item: TeachingCourse): MockGradebook {
  const loginIDs = teachingRoster(item).map((entry) => entry.student.loginID);
  return seedGradebook(item.code, loginIDs, DEFAULT_STATUS[item.code] ?? 'Draft', DEFAULT_RETURN_REASON[item.code] ?? null, teachingLimits(item));
}

const gradebooks = new Map<number, MockGradebook>();

export function mockGradebook(item: TeachingCourse): MockGradebook {
  return mockGradebookOf(item.offeringID, () => defaultGradebook(item));
}

export function mockGradebookOf(offeringID: number, seed: () => MockGradebook): MockGradebook {
  let book = gradebooks.get(offeringID);
  if (!book) {
    book = seed();
    gradebooks.set(offeringID, book);
  }
  return book;
}

export function resetMockGradebooks(): void {
  gradebooks.clear();
}

export function pendingGradeEntries(): { entries: number; courses: number } {
  let entries = 0;
  let courses = 0;
  for (const item of TEACHING_COURSES) {
    const book = mockGradebook(item);
    if (book.status !== 'Draft') continue;
    const limits = teachingLimits(item);
    let missing = 0;
    for (const row of book.marks.values()) missing += missingOf(row, limits, false, true);
    entries += missing;
    if (missing) courses += 1;
  }
  return { entries, courses };
}
