import { HttpRequest } from '@angular/common/http';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  AcademicRank,
  AcademicStatus,
  ActivityType,
  EntityStatus,
  CollegeCourseRecord,
  CollegeCourseRow,
  CollegeCourseSummary,
  CollegeDepartmentRecord,
  CollegeDepartmentRow,
  CourseRef,
  GroupType,
  AdminContactUpdate,
  CollegeAdminProfile,
  CollegeDashboard,
  CollegeRegistrationCard,
  CollegeRegistrationPeriod,
  CollegeRules,
  CollegeSchedule,
  ScheduleGroup,
  ScheduleOffering,
  CollegeInstructorRecord,
  CollegeInstructorRow,
  CollegeStudentRecord,
  CollegeStudentRow,
  CurrentUser,
  INSTRUCTOR_FORM_RANKS,
  ManualOverride,
  PermissionKey,
  RegistrationStatus,
  WeekDay,
  isGeneralDivisionLevel,
  sameLevelCoursesClash,
} from '../../../models';
import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import {
  DEPARTMENT_TOTALS,
  FCAI_DEAN,
  FCAI_NAME,
  LEVEL_TOTALS,
  MockCollegeStudent,
  MockCourse,
  MockDepartment,
  MockInstructor,
  catalogueCourse,
  collegeState,
  emailBase,
  lectureEnd,
  assistantName,
  ASSISTANTS,
  MOCK_PERIOD_TODAY,
  MockOffering,
  MockOfferingGroup,
  REGISTERED_BY_LEVEL,
  ROOMS,
  offeringRoster,
} from './mock-college-admin-data';
import { dashboardSuccess, examConflictCount, offeringResultStatus } from './mock-college-exams-results';
import { MOCK_CREDIT_LOAD, MOCK_CURRENT_TERM, MOCK_USERS, mockMaskedNationalID, mockPermission } from './mock-data';
import { fail, MockHandler, MockResult, ok, permissionDisabled } from './mock-http';
import { TEACHING_COURSES, teachingRoster } from './mock-teaching-data';

const ADMIN_NATIONAL_ID = '28806120400318';
const MASKED_ID = mockMaskedNationalID(ADMIN_NATIONAL_ID);
export const DEPARTMENT_REQUIRED_MESSAGE = 'Choose a department. Junior and Senior students must belong to a department.';
export const STUDENT_NAME_MESSAGE = 'Enter the student name and university email.';
export const STUDENT_PUT_NAME_MESSAGE = STUDENT_NAME_MESSAGE;
export const GENERAL_DIVISION_DEPARTMENT_MESSAGE = 'Freshman and Sophomore students belong to the General Division and have no department.';
export const INSTRUCTOR_NAME_MESSAGE = 'Enter the instructor name and university email.';
export const NAME_ENGLISH_LETTERS_MESSAGE = 'Enter the name in English letters.';
export const NATIONAL_ID_REQUIRED_MESSAGE = 'National ID is required.';
export const NATIONAL_ID_INVALID_MESSAGE = 'Enter a valid 14-digit National ID.';
export const NATIONAL_ID_TAKEN_MESSAGE = 'This National ID is already registered.';
export const STUDENT_DEPARTMENT_MESSAGE = 'Choose an active department of this college.';
export const STUDENT_REQUIRED_MESSAGES = {
  nameAr: 'Enter the Arabic name.',
  mobile: 'Mobile is required.',
  guardianName: 'Guardian name is required.',
  guardianMobile: 'Guardian mobile is required.',
  city: 'City is required.',
  certificateType: 'Certificate type is required.',
  schoolName: 'School name is required.',
  level: 'Level is required.',
  graduationYear: 'Graduation year is required.',
  previousScore: 'Previous score is required.',
} as const;
export const GRADUATION_YEAR_INVALID_MESSAGE = 'Enter a valid graduation year.';
export const PREVIOUS_SCORE_INVALID_MESSAGE = 'The score is a percentage from 0 to 100 with at most two decimals.';
export const tooLongMessage = (n: number) => `At most ${n} characters.`;
export const COLUMN_LENGTHS: Readonly<Record<string, number>> = {
  nameEn: 150, nameAr: 150, mobile: 20, guardianName: 150, guardianOccupation: 100, guardianMobile: 20, city: 50, certificateType: 50, schoolName: 150, specialization: 100,
};
export const RANK_NOT_VALID_MESSAGE = 'The value is not valid.';
export const RANK_NOT_ALLOWED_MESSAGE = 'Choose Professor, Associate Professor or Lecturer.';
export const HEAD_CANNOT_MOVE_MESSAGE = 'This instructor is the head of a department. Choose another head first.';

let pinnedRegistration: CollegeRegistrationCard | null = null;
export function setMockCollegeRegistration(value: CollegeRegistrationCard): void {
  pinnedRegistration = { ...value };
}

const ADMIN_PROFILE = {
  nameAr: 'سارة عادل',
  gender: 'Female',
  nationality: 'Egyptian' as string | null,
  appointedAt: '2023-09-01',
};
const DEFAULT_CONTACT: AdminContactUpdate = { mobile: '+20 102 884 6031', emergencyName: 'Mohamed Adel', emergencyPhone: '+20 100 912 4410' };
const contacts = new Map<string, AdminContactUpdate>();

export function resetMockCollegeAdminSession(): void {
  pinnedRegistration = null;
  contacts.clear();
}

export function savedAdminContact(loginID: string): AdminContactUpdate | undefined {
  return contacts.get(loginID);
}

export function mockCollegeAdminProfile(user: CurrentUser): CollegeAdminProfile {
  const contact = contacts.get(user.loginID) ?? DEFAULT_CONTACT;
  const known = MOCK_USERS.some((item) => item.loginID === user.loginID);
  return {
    role: 'CollegeAdmin',
    loginID: user.loginID,
    nameEn: user.nameEn,
    nameAr: known ? ADMIN_PROFILE.nameAr : '',
    email: user.email || `${emailBase(user.nameEn)}@hurghada.edu`,
    gender: ADMIN_PROFILE.gender,
    nationality: known ? ADMIN_PROFILE.nationality : null,
    nationalIDMasked: MASKED_ID,
    mobile: contact.mobile,
    emergencyName: contact.emergencyName,
    emergencyPhone: contact.emergencyPhone,
    collegeCode: 'FCAI',
    collegeNameEn: FCAI_NAME,
    appointedAt: known ? ADMIN_PROFILE.appointedAt : null,
    status: 'Active',
  };
}

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);

export function saveCollegeAdminContact(user: CurrentUser, body: unknown): MockResult {
  const input = (body ?? {}) as Record<string, unknown>;
  const update = { mobile: text(input['mobile']), emergencyName: text(input['emergencyName']), emergencyPhone: text(input['emergencyPhone']) };
  const fieldErrors: Record<string, string> = {};
  if (!update.mobile) fieldErrors['mobile'] = 'Mobile is required.';
  else if (update.mobile.length > 20) fieldErrors['mobile'] = 'Mobile must be 20 characters or fewer.';
  if (update.emergencyName && update.emergencyName.length > 150) fieldErrors['emergencyName'] = 'Emergency Contact must be 150 characters or fewer.';
  if (update.emergencyPhone && update.emergencyPhone.length > 20) fieldErrors['emergencyPhone'] = 'Emergency Phone must be 20 characters or fewer.';
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  contacts.set(user.loginID, { ...update, mobile: update.mobile! });
  return ok(null, 204);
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
const departmentName = (id: number | null) => (id === null ? null : collegeState.departments.find((dept) => dept.departmentID === id)?.name ?? null);

const instructorName = (staffID: number | null) => (staffID === null ? null : collegeState.instructors.find((item) => item.staffID === staffID)?.nameEn ?? null);
const time = (value: string) => `${value.slice(0, 5)}:00`;

function page<T>(items: T[], request: HttpRequest<unknown>): { items: T[]; page: number; pageSize: number; totalCount: number } {
  const pageSize = Math.min(200, Math.max(1, Number(query(request, 'pageSize')) || 10));
  const pageNumber = Math.max(1, Number(query(request, 'page')) || 1);
  return { items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), page: pageNumber, pageSize, totalCount: items.length };
}

export function mockCollegeDashboard(user: CurrentUser): CollegeDashboard {
  const statuses = collegeState.offerings.map((offering) => offeringResultStatus(offering));
  const added = collegeState.students.filter((item) => item.enrollmentDate);
  const levelTotal = (level: AcademicLevel) => LEVEL_TOTALS[level] + added.filter((item) => item.level === level).length;
  const generalDivision = levelTotal('Freshman') + levelTotal('Sophomore');
  const total = ACADEMIC_LEVEL_ORDER.reduce((sum, level) => sum + levelTotal(level), 0);
  const { passed, failed, courseCount } = dashboardSuccess();
  return {
    college: { collegeCode: 'FCAI', nameEn: FCAI_NAME, deanName: FCAI_DEAN },
    admin: { nameEn: user.nameEn },
    term: { academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName },
    registration: pinnedRegistration ?? registrationCard(),
    metrics: {
      students: total,
      instructors: collegeState.instructors.filter((item) => item.status === 'Active').length,
      courses: collegeState.courses.length,
      offeredCourses: collegeState.offerings.length,
      departments: collegeState.departments.filter((dept) => dept.status === 'Active').length,
    },
    studentsByLevel: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, count: levelTotal(level), minCredits: levelMinCredits()[level] })),
    studentsByDepartment: [
      { departmentID: null, departmentName: null, count: generalDivision },
      ...collegeState.departments
        .map((dept) => ({ dept, count: (DEPARTMENT_TOTALS[dept.code] ?? 0) + added.filter((item) => item.departmentID === dept.departmentID).length }))
        .filter(({ dept, count }) => dept.status === 'Active' || count > 0)
        .map(({ dept, count }) => ({ departmentID: dept.departmentID, departmentName: dept.name, count })),
    ],
    needsAttention: [
      { type: 'ResultsAwaitingApproval', count: statuses.filter((status) => status === 'Submitted').length, message: 'Course results waiting for approval' },
      { type: 'ExamConflicts', count: examConflictCount(), message: 'Exam timetable conflicts' },
      { type: 'RegistrationStatus', count: null, message: '' },
      { type: 'SchedulesUnpublished', count: ACADEMIC_LEVEL_ORDER.filter((level) => collegeState.scheduleStatus[level] !== 'Published').length, message: 'Level schedules not published' },
    ],
    successRate: courseCount ? { percent: passed + failed ? Math.round((passed / (passed + failed)) * 100) : 0, passed, failed, courseCount } : null,
  };
}

function studentRow(item: MockCollegeStudent): CollegeStudentRow {
  return {
    studentID: item.studentID,
    loginID: item.loginID,
    nameEn: item.nameEn,
    departmentID: item.departmentID,
    departmentName: departmentName(item.departmentID),
    level: item.level,
    advisorStaffID: item.advisorStaffID,
    advisorName: instructorName(item.advisorStaffID),
    cumulativeGPA: item.cumulativeGPA,
    earnedCredits: item.earnedCredits,
    status: item.status,
  };
}

function currentCourses(item: MockCollegeStudent): CollegeStudentRecord['currentCourses'] {
  const department = item.departmentID;
  return collegeState.offerings.map((offering) => ({ offering, course: catalogueCourse(offering.code) }))
    .filter(({ course }) => course.level === item.level && (department === null || !course.departmentIDs.length || course.departmentIDs.includes(department)))
    .map(({ offering, course }) => ({
      courseCode: course.code,
      courseName: course.name,
      instructorName: instructorName(offering.staffID) ?? '',
      lectureDay: offering.day,
      lectureStart: time(offering.start),
      lectureEnd: lectureEnd(offering.start, course.credits),
      creditHours: course.credits,
    }));
}

export function studentRecord(item: MockCollegeStudent): CollegeStudentRecord {
  const courses = currentCourses(item);
  return {
    ...studentRow(item),
    nameAr: item.nameAr,
    email: item.email,
    mobile: item.mobile,
    gender: item.gender,
    nationality: 'Egyptian',
    dateOfBirth: dateOfBirthFromNationalID(item.nationalID),
    nationalIDMasked: mockMaskedNationalID(item.nationalID),
    collegeCode: 'FCAI',
    graduationCredits: collegeState.rules.levelProgression.graduationCredits,
    registeredHours: courses.reduce((sum, course) => sum + course.creditHours, 0),
    currentCourses: courses,
    guardianName: item.guardianName,
    guardianOccupation: item.guardianOccupation,
    guardianMobile: item.guardianMobile,
    city: item.city,
    certificateType: item.certificateType,
    schoolName: item.schoolName,
    graduationYear: item.graduationYear,
    previousScore: item.previousScore,
  };
}

function listStudents(request: HttpRequest<unknown>): MockResult {
  const search = query(request, 'search').trim().toLowerCase();
  const level = query(request, 'level');
  const departmentID = query(request, 'departmentID');
  const general = query(request, 'general') === 'true';
  const status = query(request, 'status');
  const items = collegeState.students
    .filter((item) => !search || `${item.nameEn} ${item.loginID}`.toLowerCase().includes(search))
    .filter((item) => !level || item.level === level)
    .filter((item) => !general || item.departmentID === null)
    .filter((item) => !departmentID || item.departmentID === Number(departmentID))
    .filter((item) => !status || item.status === status)
    .sort((a, b) => a.loginID.localeCompare(b.loginID))
    .map(studentRow);
  return ok(page(items, request));
}

export function nextEmail(nameEn: string, extra: Iterable<string> = []): string {
  const used = new Set([...extra,...collegeState.students.map((item) => item.email), ...collegeState.instructors.map((item) => item.email), ...MOCK_USERS.map((item) => item.email)]);
  const base = emailBase(nameEn);
  let email = `${base}@hurghada.edu`;
  for (let n = 2; used.has(email); n++) email = `${base}${n}@hurghada.edu`;
  return email;
}

const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
export function temporaryPassword(): string {
  for (;;) {
    const password = Array.from({ length: 10 }, () => PASSWORD_CHARS[Math.floor(Math.random() * PASSWORD_CHARS.length)]).join('');
    if (/[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password)) return password;
  }
}

export function nextLoginID(prefix: string): string {
  const used = [...collegeState.students.map((item) => item.loginID), ...collegeState.instructors.map((item) => item.loginID), ...MOCK_USERS.map((item) => item.loginID)];
  const highest = used.filter((id) => id.startsWith(prefix) && /^\d{4}$/.test(id.slice(prefix.length))).reduce((max, id) => Math.max(max, Number(id.slice(prefix.length))), 0);
  return `${prefix}${String(highest + 1).padStart(4, '0')}`;
}

export function usedNationalIDs(): Set<string> {
  return new Set([...collegeState.students.map((item) => item.nationalID), ...collegeState.instructors.map((item) => item.nationalID), ADMIN_NATIONAL_ID]);
}

export function isValidNationalID(value: string, today = new Date()): boolean {
  if (!/^[23]\d{13}$/.test(value)) return false;
  const year = (value[0] === '2' ? 1900 : 2000) + Number(value.slice(1, 3));
  const month = Number(value.slice(3, 5));
  const day = Number(value.slice(5, 7));
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return false;
  return date.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
}

function checkNationalID(value: string | null, fieldErrors: Record<string, string>): void {
  if (!value) fieldErrors['nationalID'] = NATIONAL_ID_REQUIRED_MESSAGE;
  else if (!isValidNationalID(value)) fieldErrors['nationalID'] = NATIONAL_ID_INVALID_MESSAGE;
}

export const VALUE_NOT_VALID_MESSAGE = 'The value is not valid.';

export interface BodySpec {
  texts?: readonly string[];
  numbers?: readonly string[];
  enums?: Readonly<Record<string, readonly string[]>>;
  numberLists?: readonly string[];
}

export function unreadableBody(body: unknown, spec: BodySpec): MockResult | null {
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const present = (key: string) => input[key] !== undefined && input[key] !== null;
  for (const key of spec.texts ?? []) if (present(key) && typeof input[key] !== 'string') fieldErrors[key] = VALUE_NOT_VALID_MESSAGE;
  for (const key of spec.numbers ?? []) if (present(key) && (typeof input[key] !== 'number' || !Number.isFinite(input[key]))) fieldErrors[key] = VALUE_NOT_VALID_MESSAGE;
  for (const [key, values] of Object.entries(spec.enums ?? {})) if (present(key) && !values.includes(input[key] as string)) fieldErrors[key] = VALUE_NOT_VALID_MESSAGE;
  for (const key of spec.numberLists ?? []) if (present(key) && (!Array.isArray(input[key]) || !(input[key] as unknown[]).every((item) => typeof item === 'number' && Number.isFinite(item)))) fieldErrors[key] = VALUE_NOT_VALID_MESSAGE;
  return Object.keys(fieldErrors).length ? fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors) : null;
}

const STUDENT_BODY: BodySpec = {
  texts: ['nameEn', 'nameAr', 'nationalID', 'mobile', 'guardianName', 'guardianOccupation', 'guardianMobile', 'city', 'certificateType', 'schoolName'],
  numbers: ['departmentID', 'advisorStaffID', 'graduationYear', 'previousScore'],
  enums: { level: ACADEMIC_LEVEL_ORDER },
};
const INSTRUCTOR_BODY: BodySpec = {
  texts: ['nameEn', 'nameAr', 'nationalID', 'mobile', 'specialization'],
  numbers: ['departmentID'],
  enums: { academicRank: Object.values(AcademicRank) },
};

const nationalIdTakenResult = () => fail(409, 'national_id_taken', NATIONAL_ID_TAKEN_MESSAGE, { nationalID: NATIONAL_ID_TAKEN_MESSAGE });

function checkLengths(input: Record<string, unknown>, keys: readonly string[], fieldErrors: Record<string, string>): void {
  for (const key of keys) {
    const value = text(input[key]);
    if (value && !fieldErrors[key] && value.length > COLUMN_LENGTHS[key]) fieldErrors[key] = tooLongMessage(COLUMN_LENGTHS[key]);
  }
}

const hasEnglishLetters = (nameEn: string) => /[a-z]/i.test(nameEn);

export function genderFromNationalID(nationalID: string): string {
  return Number(nationalID[12]) % 2 === 1 ? 'Male' : 'Female';
}

export function dateOfBirthFromNationalID(nationalID: string): string | null {
  if (!/^[23]\d{13}$/.test(nationalID)) return null;
  return `${nationalID[0] === '2' ? '19' : '20'}${nationalID.slice(1, 3)}-${nationalID.slice(3, 5)}-${nationalID.slice(5, 7)}`;
}

const STUDENT_REQUIRED_TEXTS = ['nameAr', 'mobile', 'guardianName', 'guardianMobile', 'city', 'certificateType', 'schoolName'] as const;
const STUDENT_TEXT_KEYS = ['nameEn', 'nameAr', 'mobile', 'guardianName', 'guardianOccupation', 'guardianMobile', 'city', 'certificateType', 'schoolName'] as const;

interface StudentInput {
  nameEn: string | null;
  nameAr: string;
  nationalID: string | null;
  mobile: string;
  departmentID: number | null;
  level: AcademicLevel;
  advisorStaffID: number | null;
  guardianName: string;
  guardianOccupation: string | null;
  guardianMobile: string;
  city: string;
  certificateType: string;
  schoolName: string;
  graduationYear: number;
  previousScore: number;
}

const numberOrNull = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

const twoDecimalsAtMost = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9;

function readStudent(body: unknown, existing: MockCollegeStudent | null, today = new Date()): StudentInput | MockResult {
  const creating = existing === null;
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const nameEn = text(input['nameEn']);
  const nationalID = creating ? text(input['nationalID']) : null;
  if (!nameEn) fieldErrors['nameEn'] = STUDENT_NAME_MESSAGE;
  else if (creating && !hasEnglishLetters(nameEn)) fieldErrors['nameEn'] = NAME_ENGLISH_LETTERS_MESSAGE;
  if (creating) checkNationalID(nationalID, fieldErrors);
  const level = input['level'] as AcademicLevel;
  if (!ACADEMIC_LEVEL_ORDER.includes(level)) fieldErrors['level'] = STUDENT_REQUIRED_MESSAGES.level;
  const departmentID = numberOrNull(input['departmentID']);
  const departmentAllowed = (dept: MockDepartment) => dept.departmentID === departmentID && (dept.status === 'Active' || dept.departmentID === existing?.departmentID);
  if (departmentID !== null && ACADEMIC_LEVEL_ORDER.includes(level) && isGeneralDivisionLevel(level)) fieldErrors['departmentID'] = GENERAL_DIVISION_DEPARTMENT_MESSAGE;
  else if (departmentID !== null && !collegeState.departments.some(departmentAllowed)) fieldErrors['departmentID'] = STUDENT_DEPARTMENT_MESSAGE;
  else if (departmentID === null && ACADEMIC_LEVEL_ORDER.includes(level) && !isGeneralDivisionLevel(level)) fieldErrors['departmentID'] = DEPARTMENT_REQUIRED_MESSAGE;
  const advisorStaffID = numberOrNull(input['advisorStaffID']);
  if (advisorStaffID !== null && !collegeState.instructors.some((item) => item.staffID === advisorStaffID && item.status === 'Active')) fieldErrors['advisorStaffID'] = 'Choose an active instructor of this college.';
  for (const key of STUDENT_REQUIRED_TEXTS) if (!text(input[key])) fieldErrors[key] = STUDENT_REQUIRED_MESSAGES[key];
  checkLengths(input, STUDENT_TEXT_KEYS, fieldErrors);
  const graduationYear = numberOrNull(input['graduationYear']);
  if (graduationYear === null) fieldErrors['graduationYear'] = STUDENT_REQUIRED_MESSAGES.graduationYear;
  else if (!Number.isInteger(graduationYear) || graduationYear < 1950 || graduationYear > today.getFullYear()) fieldErrors['graduationYear'] = GRADUATION_YEAR_INVALID_MESSAGE;
  const previousScore = numberOrNull(input['previousScore']);
  if (previousScore === null) fieldErrors['previousScore'] = STUDENT_REQUIRED_MESSAGES.previousScore;
  else if (previousScore < 0 || previousScore > 100 || !twoDecimalsAtMost(previousScore)) fieldErrors['previousScore'] = PREVIOUS_SCORE_INVALID_MESSAGE;
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  return {
    nameEn, nameAr: text(input['nameAr']) ?? '', nationalID, mobile: text(input['mobile']) ?? '', departmentID, level, advisorStaffID,
    guardianName: text(input['guardianName'])!, guardianOccupation: text(input['guardianOccupation']), guardianMobile: text(input['guardianMobile'])!,
    city: text(input['city'])!, certificateType: text(input['certificateType'])!, schoolName: text(input['schoolName'])!,
    graduationYear: graduationYear!, previousScore: previousScore!,
  };
}

const isResult = (value: unknown): value is MockResult => typeof value === 'object' && value !== null && 'status' in value && 'body' in value;

function createStudent(user: CurrentUser, body: unknown): MockResult {
  const unreadable = unreadableBody(body, STUDENT_BODY);
  if (unreadable) return unreadable;
  const blocked = denied(user, 'college.manageStudents');
  if (blocked) return blocked;
  if (numberOrNull((body as Record<string, unknown> | null)?.['advisorStaffID']) !== null) {
    const advisorBlocked = denied(user, 'college.assignAdvisors');
    if (advisorBlocked) return advisorBlocked;
  }
  const input = readStudent(body, null);
  if (isResult(input)) return input;
  if (usedNationalIDs().has(input.nationalID!)) return nationalIdTakenResult();
  const now = new Date();
  const student: MockCollegeStudent = {
    studentID: Math.max(5000, ...collegeState.students.map((item) => item.studentID)) + 1,
    loginID: nextLoginID(`ST-${now.getFullYear()}-`),
    nameEn: input.nameEn!,
    nameAr: input.nameAr,
    nationalID: input.nationalID!,
    email: nextEmail(input.nameEn!),
    mobile: input.mobile,
    gender: genderFromNationalID(input.nationalID!),
    departmentID: input.departmentID,
    level: input.level,
    advisorStaffID: input.advisorStaffID,
    cumulativeGPA: null,
    earnedCredits: 0,
    status: 'Active',
    guardianName: input.guardianName,
    guardianOccupation: input.guardianOccupation,
    guardianMobile: input.guardianMobile,
    city: input.city,
    certificateType: input.certificateType,
    schoolName: input.schoolName,
    graduationYear: input.graduationYear,
    previousScore: input.previousScore,
    enrollmentDate: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    academicStatus: AcademicStatus.Continuing,
  };
  collegeState.students.push(student);
  return ok({ ...studentRecord(student), loginID: student.loginID, email: student.email, temporaryPassword: temporaryPassword() }, 201);
}

function updateStudent(user: CurrentUser, id: string, body: unknown): MockResult {
  const unreadable = unreadableBody(body, STUDENT_BODY);
  if (unreadable) return unreadable;
  const student = collegeState.students.find((item) => String(item.studentID) === id);
  if (!student) return fail(404, 'not_found', 'Student not found.');
  const sent = (body ?? {}) as Record<string, unknown>;
  const blocked = denied(user, 'college.manageStudents');
  if (blocked) return blocked;
  if (numberOrNull(sent['advisorStaffID']) !== student.advisorStaffID) {
    const advisorBlocked = denied(user, 'college.assignAdvisors');
    if (advisorBlocked) return advisorBlocked;
  }
  const input = readStudent(body, student);
  if (isResult(input)) return input;
  Object.assign(student, {
    nameEn: input.nameEn!, nameAr: input.nameAr, mobile: input.mobile, departmentID: input.departmentID, level: input.level, advisorStaffID: input.advisorStaffID,
    guardianName: input.guardianName, guardianOccupation: input.guardianOccupation, guardianMobile: input.guardianMobile, city: input.city,
    certificateType: input.certificateType, schoolName: input.schoolName, graduationYear: input.graduationYear, previousScore: input.previousScore,
  });
  return ok(studentRecord(student));
}

function setStudentStatus(user: CurrentUser, id: string, active: boolean): MockResult {
  const student = collegeState.students.find((item) => String(item.studentID) === id);
  if (!student) return fail(404, 'not_found', 'Student not found.');
  const blocked = denied(user, 'college.manageStudents');
  if (blocked) return blocked;
  student.status = active ? 'Active' : 'Inactive';
  return ok(null, 204);
}

function instructorRow(item: MockInstructor): CollegeInstructorRow {
  return {
    staffID: item.staffID,
    loginID: item.loginID,
    nameEn: item.nameEn,
    departmentID: item.departmentID,
    departmentName: departmentName(item.departmentID) ?? '',
    academicRank: item.academicRank,
    courses: collegeState.offerings.filter((offering) => offering.staffID === item.staffID).map((offering) => ({ courseCode: offering.code })),
    adviseeCount: collegeState.students.filter((student) => student.advisorStaffID === item.staffID).length,
    status: item.status,
  };
}

export function instructorRecord(item: MockInstructor): CollegeInstructorRecord {
  const load = collegeState.offerings.filter((offering) => offering.staffID === item.staffID).map((offering) => {
    const course = catalogueCourse(offering.code);
    return {
      offeringID: offering.offeringID,
      courseCode: course.code,
      courseName: course.name,
      level: course.level,
      lectureDay: offering.day as WeekDay,
      lectureStart: time(offering.start),
      lectureEnd: lectureEnd(offering.start, course.credits),
      roomCode: offering.roomCode,
      groupCount: offering.groups.length,
    };
  });
  const advisees = collegeState.students
    .filter((student) => student.advisorStaffID === item.staffID)
    .sort((a, b) => ACADEMIC_LEVEL_ORDER.indexOf(a.level) - ACADEMIC_LEVEL_ORDER.indexOf(b.level) || a.nameEn.localeCompare(b.nameEn))
    .map((student) => ({ studentID: student.studentID, loginID: student.loginID, nameEn: student.nameEn, level: student.level, departmentName: departmentName(student.departmentID), cumulativeGPA: student.cumulativeGPA }));
  const row = instructorRow(item);
  return {
    staffID: item.staffID,
    loginID: item.loginID,
    nameEn: item.nameEn,
    nameAr: item.nameAr,
    email: item.email,
    mobile: item.mobile,
    departmentID: item.departmentID,
    departmentName: row.departmentName,
    academicRank: item.academicRank,
    specialization: item.specialization,
    status: item.status,
    metrics: {
      courseCount: load.length,
      teachingHours: load.reduce((sum, offering) => sum + catalogueCourse(offering.courseCode).credits, 0),
      adviseeCount: advisees.length,
      groupCount: load.reduce((sum, offering) => sum + offering.groupCount, 0),
    },
    teachingLoad: load,
    advisees,
  };
}

function listInstructors(request: HttpRequest<unknown>): MockResult {
  const search = query(request, 'search').trim().toLowerCase();
  const departmentID = query(request, 'departmentID');
  const status = query(request, 'status');
  const items = collegeState.instructors
    .filter((item) => !search || `${item.nameEn} ${item.loginID}`.toLowerCase().includes(search))
    .filter((item) => !departmentID || item.departmentID === Number(departmentID))
    .filter((item) => !status || item.status === status)
    .sort((a, b) => a.loginID.localeCompare(b.loginID))
    .map(instructorRow);
  return ok(page(items, request));
}

interface InstructorInput {
  nameEn: string;
  nameAr: string;
  nationalID: string | null;
  mobile: string;
  departmentID: number;
  academicRank: AcademicRank;
  specialization: string | null;
}

function readInstructor(body: unknown, creating: boolean): InstructorInput | MockResult {
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const nameEn = text(input['nameEn']);
  const nationalID = creating ? text(input['nationalID']) : null;
  if (!nameEn) fieldErrors['nameEn'] = INSTRUCTOR_NAME_MESSAGE;
  else if (creating && !hasEnglishLetters(nameEn)) fieldErrors['nameEn'] = NAME_ENGLISH_LETTERS_MESSAGE;
  if (creating) checkNationalID(nationalID, fieldErrors);
  if (!text(input['nameAr'])) fieldErrors['nameAr'] = STUDENT_REQUIRED_MESSAGES.nameAr;
  if (!text(input['mobile'])) fieldErrors['mobile'] = STUDENT_REQUIRED_MESSAGES.mobile;
  checkLengths(input, ['nameEn', 'nameAr', 'mobile', 'specialization'], fieldErrors);
  const departmentID = numberOrNull(input['departmentID']);
  if (departmentID === null || !collegeState.departments.some((dept) => dept.departmentID === departmentID)) fieldErrors['departmentID'] = 'Choose a department of this college.';
  const academicRank = input['academicRank'] as AcademicRank;
  if (!(Object.values(AcademicRank) as unknown[]).includes(academicRank)) fieldErrors['academicRank'] = RANK_NOT_VALID_MESSAGE;
  else if (!INSTRUCTOR_FORM_RANKS.includes(academicRank)) fieldErrors['academicRank'] = RANK_NOT_ALLOWED_MESSAGE;
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  return { nameEn: nameEn!, nameAr: text(input['nameAr']) ?? '', nationalID, mobile: text(input['mobile']) ?? '', departmentID: departmentID!, academicRank, specialization: text(input['specialization']) };
}

function createInstructor(user: CurrentUser, body: unknown): MockResult {
  const unreadable = unreadableBody(body, INSTRUCTOR_BODY);
  if (unreadable) return unreadable;
  const blocked = denied(user, 'college.manageInstructors');
  if (blocked) return blocked;
  const input = readInstructor(body, true);
  if (isResult(input)) return input;
  if (usedNationalIDs().has(input.nationalID!)) return nationalIdTakenResult();
  const instructor: MockInstructor = {
    staffID: Math.max(600, ...collegeState.instructors.map((item) => item.staffID)) + 1,
    loginID: nextLoginID('INS-'),
    nameEn: input.nameEn,
    nameAr: input.nameAr,
    nationalID: input.nationalID!,
    email: nextEmail(input.nameEn),
    mobile: input.mobile,
    departmentID: input.departmentID,
    academicRank: input.academicRank,
    specialization: input.specialization,
    status: 'Active',
  };
  collegeState.instructors.push(instructor);
  return ok({ ...instructorRecord(instructor), loginID: instructor.loginID, email: instructor.email, temporaryPassword: temporaryPassword() }, 201);
}

function updateInstructor(user: CurrentUser, id: string, body: unknown): MockResult {
  const unreadable = unreadableBody(body, INSTRUCTOR_BODY);
  if (unreadable) return unreadable;
  const instructor = collegeState.instructors.find((item) => String(item.staffID) === id);
  if (!instructor) return fail(404, 'not_found', 'Instructor not found.');
  const blocked = denied(user, 'college.manageInstructors');
  if (blocked) return blocked;
  const input = readInstructor(body, false);
  if (isResult(input)) return input;
  if (input.departmentID !== instructor.departmentID && collegeState.departments.some((dept) => dept.headStaffID === instructor.staffID)) {
    return fail(400, 'validation_error', 'Check the highlighted fields.', { departmentID: HEAD_CANNOT_MOVE_MESSAGE });
  }
  Object.assign(instructor, { nameEn: input.nameEn, nameAr: input.nameAr, mobile: input.mobile, departmentID: input.departmentID, academicRank: input.academicRank, specialization: input.specialization });
  return ok(instructorRecord(instructor));
}

function setInstructorStatus(user: CurrentUser, id: string, active: boolean): MockResult {
  const instructor = collegeState.instructors.find((item) => String(item.staffID) === id);
  if (!instructor) return fail(404, 'not_found', 'Instructor not found.');
  const blocked = denied(user, 'college.manageInstructors');
  if (blocked) return blocked;
  instructor.status = active ? 'Active' : 'Inactive';
  return ok(null, 204);
}

export const DEPARTMENT_REQUIRED_SENTENCE = 'Enter the department name and code.';
export const DEPARTMENT_CODE_TAKEN = 'This department code is already used.';
export const HEAD_AT_CREATION = 'A new department has no instructors yet. Choose the head after adding instructors.';
export const HEAD_NOT_IN_DEPARTMENT = 'The head must be an active instructor of this department.';
export const HEAD_ELSEWHERE = 'This instructor already heads another department.';

function departmentRow(dept: MockDepartment): CollegeDepartmentRow {
  return {
    departmentID: dept.departmentID,
    code: dept.code,
    name: dept.name,
    headStaffID: dept.headStaffID,
    headName: instructorName(dept.headStaffID),
    studentCount: collegeState.students.filter((item) => item.departmentID === dept.departmentID && !isGeneralDivisionLevel(item.level)).length,
    courseCount: collegeState.courses.filter((course) => course.departmentIDs.includes(dept.departmentID)).length,
    instructorCount: collegeState.instructors.filter((item) => item.departmentID === dept.departmentID && item.status === 'Active').length,
    status: dept.status,
  };
}

export function departmentRecord(dept: MockDepartment): CollegeDepartmentRecord {
  const row = departmentRow(dept);
  const juniorSenior = (level: AcademicLevel) => (isGeneralDivisionLevel(level) ? 0 : collegeState.students.filter((item) => item.departmentID === dept.departmentID && item.level === level).length);
  return {
    departmentID: dept.departmentID,
    code: dept.code,
    name: dept.name,
    headStaffID: dept.headStaffID,
    headName: row.headName,
    status: dept.status,
    metrics: { students: row.studentCount, courses: row.courseCount, instructors: row.instructorCount },
    studentsByLevel: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, count: juniorSenior(level) })),
    instructors: collegeState.instructors
      .filter((item) => item.departmentID === dept.departmentID && item.status === 'Active')
      .map(({ staffID, loginID, nameEn, academicRank }) => ({ staffID, loginID, nameEn, academicRank })),
    courses: sortByCode(collegeState.courses.filter((course) => course.departmentIDs.includes(dept.departmentID))).map((course) => ({
      courseID: course.courseID, code: course.code, name: course.name, level: course.level, creditHours: course.credits, activityType: course.activityType,
    })),
  };
}

function listDepartments(request: HttpRequest<unknown>): MockResult {
  const search = query(request, 'search').trim().toLowerCase();
  const items = sortByCode(collegeState.departments)
    .map(departmentRow)
    .filter((row) => !search || `${row.name} ${row.code} ${row.headName ?? ''}`.toLowerCase().includes(search));
  return ok(page(items, request));
}

const findDepartment = (id: string) => collegeState.departments.find((item) => String(item.departmentID) === id);

const DEPARTMENT_BODY: BodySpec = { texts: ['code', 'name'], numbers: ['headStaffID'], enums: { status: Object.values(EntityStatus) } };

function createDepartment(user: CurrentUser, body: unknown): MockResult {
  const unreadable = unreadableBody(body, DEPARTMENT_BODY);
  if (unreadable) return unreadable;
  const blocked = denied(user, 'college.manageDepartments');
  if (blocked) return blocked;
  const input = (body ?? {}) as Record<string, unknown>;
  const code = text(input['code'])?.toUpperCase() ?? null;
  const name = text(input['name']);
  if (!code || !name) return fail(400, 'validation_error', DEPARTMENT_REQUIRED_SENTENCE);
  if (input['headStaffID'] !== null && input['headStaffID'] !== undefined) return fail(400, 'validation_error', 'Check the highlighted fields.', { headStaffID: HEAD_AT_CREATION });
  if (collegeState.departments.some((item) => item.code.toLowerCase() === code.toLowerCase())) return fail(400, 'validation_error', DEPARTMENT_CODE_TAKEN, { code: DEPARTMENT_CODE_TAKEN });
  const dept: MockDepartment = { departmentID: Math.max(0, ...collegeState.departments.map((item) => item.departmentID)) + 1, code, name, headStaffID: null, status: 'Active' };
  collegeState.departments.push(dept);
  return ok(departmentRecord(dept), 201);
}

function updateDepartment(user: CurrentUser, id: string, body: unknown): MockResult {
  const unreadable = unreadableBody(body, DEPARTMENT_BODY);
  if (unreadable) return unreadable;
  const dept = findDepartment(id);
  if (!dept) return fail(404, 'not_found', 'Department not found.');
  const blocked = denied(user, 'college.manageDepartments');
  if (blocked) return blocked;
  const input = (body ?? {}) as Record<string, unknown>;
  const name = text(input['name']);
  if (!name) return fail(400, 'validation_error', DEPARTMENT_REQUIRED_SENTENCE);
  const headStaffID = numberOrNull(input['headStaffID']);
  if (headStaffID !== null) {
    const head = collegeState.instructors.find((item) => item.staffID === headStaffID);
    if (!head || head.status !== 'Active' || head.departmentID !== dept.departmentID) return fail(400, 'validation_error', 'Check the highlighted fields.', { headStaffID: HEAD_NOT_IN_DEPARTMENT });
    if (collegeState.departments.some((item) => item !== dept && item.headStaffID === headStaffID)) return fail(400, 'validation_error', 'Check the highlighted fields.', { headStaffID: HEAD_ELSEWHERE });
  }
  Object.assign(dept, { name, headStaffID });
  return ok(departmentRecord(dept));
}

function setDepartmentStatus(user: CurrentUser, id: string, active: boolean): MockResult {
  const dept = findDepartment(id);
  if (!dept) return fail(404, 'not_found', 'Department not found.');
  const blocked = denied(user, 'college.manageDepartments');
  if (blocked) return blocked;
  dept.status = active ? 'Active' : 'Inactive';
  return ok(null, 204);
}

export const COURSE_REQUIRED_SENTENCE = 'Enter the course code and name.';
export const COURSE_DEPARTMENT_REQUIRED = 'A Junior or Senior course must be offered to at least one department.';
export const COURSE_CREDIT_HOURS_MESSAGE = 'Credit hours must be from 1 to 4.';
export const COURSE_PREREQUISITE_NOT_OURS = 'Choose a course of this college.';
export const courseCodeTaken = (code: string) => `The course code ${code} is already used in this college.`;

const sortByCode = <T extends { code: string }>(items: T[]) => [...items].sort((a, b) => a.code.localeCompare(b.code));
const courseRef = (courseID: number | null): CourseRef | null => {
  const course = courseID === null ? undefined : collegeState.courses.find((item) => item.courseID === courseID);
  return course ? { courseID: course.courseID, code: course.code, name: course.name } : null;
};
const linkedDepartments = (course: MockCourse) => collegeState.departments.filter((dept) => course.departmentIDs.includes(dept.departmentID));

function courseRow(course: MockCourse): CollegeCourseRow {
  const departments = linkedDepartments(course).map(({ departmentID, code }) => ({ departmentID, code }));
  return {
    courseID: course.courseID,
    code: course.code,
    name: course.name,
    level: course.level,
    creditHours: course.credits,
    activityType: course.activityType,
    prerequisite: courseRef(course.prerequisiteCourseID),
    departments,
    isShared: departments.length > 1,
    status: course.status,
  };
}

const plusHours = (start: string, hours: number) => `${String(Number(start.slice(0, 2)) + hours).padStart(2, '0')}${start.slice(2, 5)}:00`;

function enrolledCount(course: MockCourse): number {
  const offering = collegeState.offerings.find((item) => item.code === course.code);
  return offering ? offeringRoster(offering.offeringID, offering.code).length : 0;
}

export function courseRecord(course: MockCourse): CollegeCourseRecord {
  const offering = collegeState.offerings.find((item) => item.code === course.code);
  const groupType: GroupType | null = course.activityType === 'None' ? null : course.activityType;
  return {
    ...courseRow(course),
    departments: linkedDepartments(course).map(({ departmentID, code, name }) => ({ departmentID, code, name })),
    enrolledCount: enrolledCount(course),
    lastTermSuccessRate: course.lastTermSuccessRate,
    thisTerm: offering
      ? {
          offeringID: offering.offeringID,
          instructorName: instructorName(offering.staffID) ?? '',
          lecture: { day: offering.day, startTime: time(offering.start), endTime: lectureEnd(offering.start, course.credits), roomCode: offering.roomCode },
          groups: groupType
            ? offering.groups.map((group) => ({
                groupNumber: group.groupNumber, groupType, taName: assistantName(group.taStaffID), day: group.day,
                startTime: time(group.start), endTime: plusHours(group.start, 2), roomCode: group.roomCode, seatCapacity: group.seats,
              }))
            : [],
        }
      : null,
  } as CollegeCourseRecord;
}

function courseTable(request: HttpRequest<unknown>, inScope: (course: MockCourse) => boolean): MockResult {
  const search = query(request, 'search').trim().toLowerCase();
  const level = query(request, 'level');
  const items = sortByCode(collegeState.courses)
    .filter(inScope)
    .filter((course) => !search || `${course.code} ${course.name}`.toLowerCase().includes(search))
    .filter((course) => !level || course.level === level)
    .map(courseRow);
  return ok(page(items, request));
}

function courseSummary(): CollegeCourseSummary {
  const general = collegeState.courses.filter((course) => !course.departmentIDs.length);
  return {
    general: { courseCount: general.length, activeCount: general.filter((course) => course.status === 'Active').length },
    departments: collegeState.departments.map((dept) => {
      const row = departmentRow(dept);
      const linked = collegeState.courses.filter((course) => course.departmentIDs.includes(dept.departmentID));
      return { departmentID: dept.departmentID, code: dept.code, name: dept.name, headName: row.headName, status: dept.status, courseCount: linked.length, activeCount: linked.filter((course) => course.status === 'Active').length, studentCount: row.studentCount };
    }),
  };
}

const findCourse = (id: string) => collegeState.courses.find((item) => String(item.courseID) === id);

interface CourseInput {
  code: string;
  name: string;
  level: AcademicLevel;
  credits: number;
  activityType: ActivityType;
  prerequisiteCourseID: number | null;
  departmentIDs: number[];
}

function readCourse(body: unknown, existing: MockCourse | null): CourseInput | MockResult {
  const input = (body ?? {}) as Record<string, unknown>;
  const code = existing ? existing.code : (text(input['code'])?.toUpperCase() ?? null);
  const name = text(input['name']);
  if (!code || !name) return fail(400, 'validation_error', COURSE_REQUIRED_SENTENCE);
  const fieldErrors: Record<string, string> = {};
  const level = input['level'] as AcademicLevel;
  if (!ACADEMIC_LEVEL_ORDER.includes(level)) fieldErrors['level'] = 'Choose a level.';
  const credits = numberOrNull(input['creditHours']);
  if (credits === null || !Number.isInteger(credits) || credits < 1 || credits > 4) fieldErrors['creditHours'] = COURSE_CREDIT_HOURS_MESSAGE;
  const activityType = input['activityType'] as ActivityType;
  if (!(['Section', 'Lab', 'None'] as string[]).includes(activityType)) fieldErrors['activityType'] = 'Choose the type.';
  const rawDepartments = Array.isArray(input['departmentIDs']) ? input['departmentIDs'] : [];
  const departmentIDs = [...new Set(rawDepartments.map((value) => numberOrNull(value)))];
  if (departmentIDs.some((id) => id === null || !collegeState.departments.some((dept) => dept.departmentID === id))) fieldErrors['departmentIDs'] = 'Choose departments of this college.';
  else if (!departmentIDs.length && ACADEMIC_LEVEL_ORDER.includes(level) && !isGeneralDivisionLevel(level)) fieldErrors['departmentIDs'] = COURSE_DEPARTMENT_REQUIRED;
  const prerequisiteCourseID = numberOrNull(input['prerequisiteCourseID']);
  if (prerequisiteCourseID !== null) {
    if (existing && prerequisiteCourseID === existing.courseID) fieldErrors['prerequisiteCourseID'] = 'A course cannot be its own prerequisite.';
    else if (!collegeState.courses.some((item) => item.courseID === prerequisiteCourseID)) fieldErrors['prerequisiteCourseID'] = COURSE_PREREQUISITE_NOT_OURS;
  }
  if (!existing && collegeState.courses.some((item) => item.code.toLowerCase() === code.toLowerCase())) fieldErrors['code'] = courseCodeTaken(code);
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  return { code, name, level, credits: credits!, activityType, prerequisiteCourseID, departmentIDs: departmentIDs as number[] };
}

const COURSE_BODY: BodySpec = {
  texts: ['code', 'name'],
  numbers: ['creditHours', 'prerequisiteCourseID'],
  enums: { level: ACADEMIC_LEVEL_ORDER, activityType: Object.values(ActivityType) },
  numberLists: ['departmentIDs'],
};

function createCourse(user: CurrentUser, body: unknown): MockResult {
  const unreadable = unreadableBody(body, COURSE_BODY);
  if (unreadable) return unreadable;
  const blocked = denied(user, 'college.manageCourses');
  if (blocked) return blocked;
  const input = readCourse(body, null);
  if (isResult(input)) return input;
  const course: MockCourse = { courseID: Math.max(0, ...collegeState.courses.map((item) => item.courseID)) + 1, ...input, status: 'Active', lastTermSuccessRate: null };
  collegeState.courses.push(course);
  return ok(courseRecord(course), 201);
}

function updateCourse(user: CurrentUser, id: string, body: unknown): MockResult {
  const unreadable = unreadableBody(body, COURSE_BODY);
  if (unreadable) return unreadable;
  const course = findCourse(id);
  if (!course) return fail(404, 'not_found', 'Course not found.');
  const blocked = denied(user, 'college.manageCourses');
  if (blocked) return blocked;
  const input = readCourse(body, course);
  if (isResult(input)) return input;
  Object.assign(course, { ...input, code: course.code });
  return ok(courseRecord(course));
}

function setCourseStatus(user: CurrentUser, id: string, active: boolean): MockResult {
  const course = findCourse(id);
  if (!course) return fail(404, 'not_found', 'Course not found.');
  const blocked = denied(user, 'college.manageCourses');
  if (blocked) return blocked;
  course.status = active ? 'Active' : 'Inactive';
  return ok(null, 204);
}

const SCHEDULE_DAYS: readonly WeekDay[] = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const SCHEDULE_DAY_NAMES: Record<WeekDay, string> = { Sat: 'Saturday', Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday' };
const START_TIMES = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
export const ALREADY_OFFERED_MESSAGE = 'This course is already scheduled this term.';
export const GROUP_HAS_STUDENTS_MESSAGE = 'Students have already chosen this group, so it cannot be removed.';
export const NO_GROUPS_MESSAGE = 'This course has no section or lab groups.';

const addHours = (start: string, hours: number) => `${String(Number(start.slice(0, 2)) + hours).padStart(2, '0')}${start.slice(2, 5)}`;
const hhmm = (value: unknown) => (typeof value === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(value) ? value.slice(0, 5) : null);
const groupKind = (course: MockCourse): GroupType => (course.activityType === 'Lab' ? 'Lab' : 'Section');

interface MockMeeting {
  key: string;
  kind: 'Lecture' | GroupType;
  code: string;
  level: AcademicLevel;
  departmentIDs: number[];
  group: number | null;
  day: WeekDay;
  start: string;
  end: string;
  room: string;
  staffID: number;
  person: string;
  seats: number | null;
}

function scheduleMeetings(offerings: readonly MockOffering[]): MockMeeting[] {
  return offerings.flatMap((offering) => {
    const course = catalogueCourse(offering.code);
    const lecture: MockMeeting = {
      key: `L${offering.offeringID}`, kind: 'Lecture', code: course.code, level: course.level, departmentIDs: course.departmentIDs, group: null, day: offering.day, start: offering.start,
      end: addHours(offering.start, course.credits), room: offering.roomCode, staffID: offering.staffID, person: instructorName(offering.staffID) ?? '', seats: null,
    };
    const groups = offering.groups.map((group): MockMeeting => ({
      key: `G${group.groupID}`, kind: groupKind(course), code: course.code, level: course.level, departmentIDs: course.departmentIDs, group: group.groupNumber, day: group.day, start: group.start,
      end: addHours(group.start, 2), room: group.roomCode, staffID: group.taStaffID, person: assistantName(group.taStaffID), seats: group.seats,
    }));
    return [lecture, ...groups];
  });
}

interface MockConflict {
  type: 'room' | 'instructor' | 'ta' | 'level' | 'capacity';
  first: string;
  second: string | null;
  day: WeekDay;
  from: string;
  to: string;
  message: string;
}

export function scheduleConflictsOf(offerings: readonly MockOffering[], changedKey: string): MockConflict[] {
  const all = scheduleMeetings(offerings);
  const changed = all.find((item) => item.key === changedKey);
  if (!changed) return [];
  const conflicts: MockConflict[] = [];
  for (const other of all) {
    if (other.key === changedKey || other.day !== changed.day || !(changed.start < other.end && other.start < changed.end)) continue;
    const when = `${SCHEDULE_DAY_NAMES[other.day]} ${other.start}–${other.end}`;
    const label = `${other.code} ${other.kind}${other.group ? ` ${other.group}` : ''}`;
    const base = { first: changed.code, second: other.code, day: other.day, from: `${other.start}:00`, to: `${other.end}:00` };
    const lectureInvolved = other.kind === 'Lecture' || changed.kind === 'Lecture';
    if (other.room === changed.room) conflicts.push({ type: 'room', ...base, message: `${changed.room} is already booked for ${label} on ${when}.` });
    else if (other.staffID === changed.staffID) conflicts.push({ type: changed.kind === 'Lecture' ? 'instructor' : 'ta', ...base, message: `${changed.person} already teaches ${label} on ${when}.` });
    else if (other.level === changed.level && lectureInvolved && other.code !== changed.code && sameLevelCoursesClash(other.departmentIDs, changed.departmentIDs)) conflicts.push({ type: 'level', ...base, message: `${changed.level} students have the ${other.code} ${other.kind.toLowerCase()} on ${when}.` });
    else if (other.code === changed.code && lectureInvolved) conflicts.push({ type: 'level', ...base, message: `This overlaps the ${changed.code} ${other.kind.toLowerCase()} on ${when}.` });
  }
  const room = ROOMS.find((item) => item.roomCode === changed.room);
  if (changed.seats !== null && room && changed.seats > room.capacity) {
    conflicts.push({
      type: 'capacity', first: changed.code, second: null, day: changed.day, from: `${changed.start}:00`, to: `${changed.end}:00`,
      message: `${room.roomCode} seats ${room.capacity}, but ${changed.code} ${changed.kind}${changed.group ? ` ${changed.group}` : ''} needs ${changed.seats} seats.`,
    });
  }
  return conflicts;
}

export function scheduleConflictOf(offerings: readonly MockOffering[], changedKey: string): MockConflict | null {
  return scheduleConflictsOf(offerings, changedKey)[0] ?? null;
}

function scheduleGroup(course: MockCourse, group: MockOfferingGroup): ScheduleGroup {
  return {
    groupID: group.groupID, groupNumber: group.groupNumber, groupType: groupKind(course), taStaffID: group.taStaffID, taName: assistantName(group.taStaffID),
    day: group.day, startTime: time(group.start), endTime: `${addHours(group.start, 2)}:00`, roomCode: group.roomCode, seatCapacity: group.seats,
  };
}

function scheduleOffering(offering: MockOffering): ScheduleOffering {
  const course = catalogueCourse(offering.code);
  return {
    offeringID: offering.offeringID, instructorStaffID: offering.staffID, instructorName: instructorName(offering.staffID) ?? '',
    day: offering.day, startTime: time(offering.start), endTime: lectureEnd(offering.start, course.credits), roomCode: offering.roomCode,
    groups: offering.groups.map((group) => scheduleGroup(course, group)),
  };
}

export const LEVEL_REQUIRED_MESSAGE = 'Choose a level.';

function scheduleLevel(request: HttpRequest<unknown>): AcademicLevel | null {
  const level = query(request, 'level') as AcademicLevel;
  return ACADEMIC_LEVEL_ORDER.includes(level) ? level : null;
}

const levelRequired = () => fail(400, 'validation_error', 'Check the highlighted fields.', { level: LEVEL_REQUIRED_MESSAGE });

export function mockCollegeSchedule(level: AcademicLevel): CollegeSchedule {
  return {
    term: { academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName },
    level,
    status: collegeState.scheduleStatus[level],
    levelStatuses: ACADEMIC_LEVEL_ORDER.map((item) => ({ level: item, status: collegeState.scheduleStatus[item] })),
    courses: sortByCode(collegeState.courses)
      .filter((course) => course.level === level && course.status === 'Active')
      .map((course) => {
        const offering = collegeState.offerings.find((item) => item.code === course.code);
        return { courseID: course.courseID, courseCode: course.code, courseName: course.name, creditHours: course.credits, activityType: course.activityType,
          departmentIDs: [...course.departmentIDs].sort((a, b) => a - b), offering: offering ? scheduleOffering(offering) : null };
      }),
    bookings: scheduleMeetings(collegeState.offerings).map((item) => ({
      kind: item.kind, courseCode: item.code, level: item.level, departmentIDs: [...item.departmentIDs].sort((a, b) => a - b), groupNumber: item.group, day: item.day,
      startTime: `${item.start}:00`, endTime: `${item.end}:00`, roomCode: item.room, staffID: item.staffID,
    })),
  };
}

function markEdited(level: AcademicLevel): void {
  if (collegeState.scheduleStatus[level] === 'Published') collegeState.scheduleStatus[level] = 'UnpublishedChanges';
}

function commitSchedule(next: MockOffering[], changedKey: string, level: AcademicLevel): MockResult | null {
  const conflicts = scheduleConflictsOf(next, changedKey);
  if (conflicts.length) return { status: 409, body: { code: 'schedule_conflict', message: conflicts[0].message, conflicts } };
  collegeState.offerings = next;
  markEdited(level);
  return null;
}

const copyOfferings = () => collegeState.offerings.map((item) => ({ ...item, groups: item.groups.map((group) => ({ ...group })) }));
const findRoom = (value: unknown) => ROOMS.find((room) => room.roomCode === value && (room.collegeCode === null || room.collegeCode === 'FCAI'));

export const INSTRUCTOR_NOT_ELIGIBLE_MESSAGE = 'Choose an active instructor of a department that offers this course.';
export const COURSE_INACTIVE_MESSAGE = 'This course is inactive and cannot be scheduled.';
export const SEATS_BELOW_CHOSEN_MESSAGE = (chosen: number) => `${chosen} students have already chosen this group, so it needs at least ${chosen} seats.`;

export function eligibleInstructor(course: MockCourse, staffID: number): boolean {
  return collegeState.instructors.some(
    (item) => item.staffID === staffID && item.status === 'Active' && (course.departmentIDs.length === 0 || course.departmentIDs.includes(item.departmentID)),
  );
}

export function chosenStudents(offering: MockOffering, group: MockOfferingGroup): number {
  if (!collegeState.groupsWithStudents.has(group.groupID)) return 0;
  const mine = TEACHING_COURSES.find((item) => item.code === offering.code);
  const roster = mine ? teachingRoster(mine).filter((entry) => entry.groupNumber === group.groupNumber).length : 0;
  return Math.max(1, roster);
}

interface LectureInput {
  staffID: number;
  day: WeekDay;
  start: string;
  roomCode: string;
}

function readLecture(body: unknown, course: MockCourse): LectureInput | MockResult {
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const staffID = numberOrNull(input['instructorStaffID']);
  if (staffID === null || !eligibleInstructor(course, staffID)) fieldErrors['instructorStaffID'] = INSTRUCTOR_NOT_ELIGIBLE_MESSAGE;
  const day = input['lectureDay'] as WeekDay;
  if (!SCHEDULE_DAYS.includes(day)) fieldErrors['lectureDay'] = 'Choose a day from Saturday to Thursday.';
  const start = hhmm(input['lectureStart']);
  if (!start || !START_TIMES.includes(start) || addHours(start, course.credits) > '18:00') fieldErrors['lectureStart'] = 'Choose a start time that ends by 18:00.';
  if (!findRoom(input['lectureRoomCode'])) fieldErrors['lectureRoomCode'] = 'Choose a room.';
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  return { staffID: staffID!, day, start: start!, roomCode: input['lectureRoomCode'] as string };
}

interface GroupInput {
  taStaffID: number;
  day: WeekDay;
  start: string;
  roomCode: string;
  seats: number;
}

function readGroup(body: unknown): GroupInput | MockResult {
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const taStaffID = numberOrNull(input['taStaffID']);
  if (taStaffID === null || !ASSISTANTS.some((item) => item.staffID === taStaffID)) fieldErrors['taStaffID'] = 'Choose a teaching assistant.';
  const day = input['day'] as WeekDay;
  if (!SCHEDULE_DAYS.includes(day)) fieldErrors['day'] = 'Choose a day from Saturday to Thursday.';
  const start = hhmm(input['startTime']);
  if (!start || !START_TIMES.includes(start)) fieldErrors['startTime'] = 'Choose a start time that ends by 18:00.';
  if (!findRoom(input['roomCode'])) fieldErrors['roomCode'] = 'Choose a room.';
  const seats = numberOrNull(input['seatCapacity']);
  if (seats === null || !Number.isInteger(seats) || seats < 1) fieldErrors['seatCapacity'] = 'Seats must be a whole number of at least 1.';
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  return { taStaffID: taStaffID!, day, start: start!, roomCode: input['roomCode'] as string, seats: seats! };
}

function createOffering(user: CurrentUser, body: unknown): MockResult {
  const blocked = denied(user, 'college.lectureSchedule');
  if (blocked) return blocked;
  const course = collegeState.courses.find((item) => item.courseID === numberOrNull((body as Record<string, unknown> | null)?.['courseID']));
  if (!course) return fail(404, 'not_found', 'Course not found.');
  if (course.status !== 'Active') return fail(400, 'validation_error', 'Check the highlighted fields.', { courseID: COURSE_INACTIVE_MESSAGE });
  if (collegeState.offerings.some((item) => item.code === course.code)) return fail(409, 'already_offered', ALREADY_OFFERED_MESSAGE);
  const input = readLecture(body, course);
  if (isResult(input)) return input;
  const offering: MockOffering = {
    offeringID: Math.max(0, ...collegeState.offerings.map((item) => item.offeringID)) + 1,
    code: course.code, staffID: input.staffID, day: input.day, start: input.start, roomCode: input.roomCode, groups: [],
  };
  const refused = commitSchedule([...copyOfferings(), offering], `L${offering.offeringID}`, course.level);
  return refused ?? ok(scheduleOffering(offering), 201);
}

function updateOffering(user: CurrentUser, id: string, body: unknown): MockResult {
  const current = collegeState.offerings.find((item) => String(item.offeringID) === id);
  if (!current) return fail(404, 'not_found', 'Offering not found.');
  const blocked = denied(user, 'college.lectureSchedule');
  if (blocked) return blocked;
  const course = catalogueCourse(current.code);
  const input = readLecture(body, course);
  if (isResult(input)) return input;
  const next = copyOfferings();
  const offering = next.find((item) => item.offeringID === current.offeringID)!;
  Object.assign(offering, { staffID: input.staffID, day: input.day, start: input.start, roomCode: input.roomCode });
  const refused = commitSchedule(next, `L${offering.offeringID}`, course.level);
  return refused ?? ok(scheduleOffering(offering));
}

function createGroup(user: CurrentUser, body: unknown): MockResult {
  const blocked = denied(user, 'college.lectureSchedule');
  if (blocked) return blocked;
  const current = collegeState.offerings.find((item) => item.offeringID === numberOrNull((body as Record<string, unknown> | null)?.['offeringID']));
  if (!current) return fail(404, 'not_found', 'Offering not found.');
  const course = catalogueCourse(current.code);
  if (course.activityType === 'None') return fail(400, 'no_groups_for_course', NO_GROUPS_MESSAGE);
  const input = readGroup(body);
  if (isResult(input)) return input;
  const next = copyOfferings();
  const offering = next.find((item) => item.offeringID === current.offeringID)!;
  const groupNumber = Math.max(0, ...offering.groups.map((item) => item.groupNumber)) + 1;
  const used = new Set(next.flatMap((item) => item.groups.map((group) => group.groupID)));
  let groupID = offering.offeringID * 10 + groupNumber;
  while (used.has(groupID)) groupID++;
  const group: MockOfferingGroup = { groupID, groupNumber, taStaffID: input.taStaffID, day: input.day, start: input.start, roomCode: input.roomCode, seats: input.seats };
  offering.groups.push(group);
  const refused = commitSchedule(next, `G${groupID}`, course.level);
  return refused ?? ok(scheduleGroup(course, group), 201);
}

function findGroup(id: string): { offering: MockOffering; group: MockOfferingGroup } | null {
  for (const offering of collegeState.offerings) {
    const group = offering.groups.find((item) => String(item.groupID) === id);
    if (group) return { offering, group };
  }
  return null;
}

function updateGroup(user: CurrentUser, id: string, body: unknown): MockResult {
  const found = findGroup(id);
  if (!found) return fail(404, 'not_found', 'Group not found.');
  const blocked = denied(user, 'college.lectureSchedule');
  if (blocked) return blocked;
  const input = readGroup(body);
  if (isResult(input)) return input;
  const course = catalogueCourse(found.offering.code);
  const chosen = chosenStudents(found.offering, found.group);
  if (input.seats < chosen) return fail(400, 'validation_error', 'Check the highlighted fields.', { seatCapacity: SEATS_BELOW_CHOSEN_MESSAGE(chosen) });
  const next = copyOfferings();
  const group = next.flatMap((item) => item.groups).find((item) => item.groupID === found.group.groupID)!;
  Object.assign(group, { taStaffID: input.taStaffID, day: input.day, start: input.start, roomCode: input.roomCode, seats: input.seats });
  const refused = commitSchedule(next, `G${group.groupID}`, course.level);
  return refused ?? ok(scheduleGroup(course, group));
}

function deleteGroup(user: CurrentUser, id: string): MockResult {
  const found = findGroup(id);
  if (!found) return fail(404, 'not_found', 'Group not found.');
  const blocked = denied(user, 'college.lectureSchedule');
  if (blocked) return blocked;
  if (chosenStudents(found.offering, found.group) > 0) return fail(409, 'group_has_students', GROUP_HAS_STUDENTS_MESSAGE);
  found.offering.groups = found.offering.groups.filter((item) => item !== found.group);
  markEdited(catalogueCourse(found.offering.code).level);
  return ok(null, 204);
}

function publishSchedule(user: CurrentUser, request: HttpRequest<unknown>): MockResult {
  const blocked = denied(user, 'college.lectureSchedule');
  if (blocked) return blocked;
  const level = scheduleLevel(request);
  if (!level) return levelRequired();
  const publishedAt = new Date().toISOString();
  collegeState.scheduleStatus[level] = 'Published';
  collegeState.publishedAt[level] = publishedAt;
  return ok({ status: 'Published', publishedAt });
}

export const NO_PERIOD_MESSAGE = 'No registration period is saved yet.';
export const CLOSES_BEFORE_OPENS_MESSAGE = 'The closing date must be on or after the opening date.';
const dayNumber = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
};
const isIsoDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(dayNumber(value));

export function registrationPeriod(): CollegeRegistrationPeriod {
  const period = collegeState.period;
  let status: RegistrationStatus = 'Closed';
  let daysUntilChange: number | null = null;
  if (period.manualOverride === 'ForcedClosed') status = 'Closed';
  else if (period.manualOverride === 'ForcedOpen') status = 'Open';
  else if (period.opensAt && period.closesAt) {
    const today = dayNumber(MOCK_PERIOD_TODAY);
    const opens = dayNumber(period.opensAt);
    const closes = dayNumber(period.closesAt);
    if (today < opens) [status, daysUntilChange] = ['Scheduled', opens - today];
    else if (today <= closes) [status, daysUntilChange] = ['Open', closes - today];
  }
  return {
    term: { academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName },
    opensAt: period.opensAt,
    closesAt: period.closesAt,
    manualOverride: period.manualOverride,
    status,
    daysUntilChange,
    progress: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, registered: REGISTERED_BY_LEVEL[level], total: LEVEL_TOTALS[level] })),
  };
}

function registrationCard(): CollegeRegistrationCard {
  const { status, manualOverride, daysUntilChange } = registrationPeriod();
  return { status, manualOverride, daysUntilChange };
}

function savePeriod(user: CurrentUser, body: unknown): MockResult {
  const blocked = denied(user, 'college.registrationPeriod');
  if (blocked) return blocked;
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  if (!isIsoDate(input['opensAt'])) fieldErrors['opensAt'] = 'Choose the opening date.';
  if (!isIsoDate(input['closesAt'])) fieldErrors['closesAt'] = 'Choose the closing date.';
  else if (isIsoDate(input['opensAt']) && dayNumber(input['closesAt']) < dayNumber(input['opensAt'])) fieldErrors['closesAt'] = CLOSES_BEFORE_OPENS_MESSAGE;
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  collegeState.period = { ...collegeState.period, opensAt: input['opensAt'] as string, closesAt: input['closesAt'] as string };
  return ok(registrationPeriod());
}

function overridePeriod(user: CurrentUser, manualOverride: ManualOverride): MockResult {
  const blocked = denied(user, 'college.overrideRegistration');
  if (blocked) return blocked;
  if (collegeState.period.opensAt === null && collegeState.period.closesAt === null) return fail(404, 'not_found', NO_PERIOD_MESSAGE);
  collegeState.period = { ...collegeState.period, manualOverride };
  return ok(null, 204);
}

export const PROGRESSION_MESSAGE = 'Each level must start above the previous one, and graduation must be above Senior.';
export const ATTENDANCE_MESSAGE = 'The deprivation threshold must be below the warning threshold.';
export const CREDIT_LOAD_MESSAGE = 'Maximum credit hours must be between 3 and 24.';
export const ATTENDANCE_RANGE_MESSAGE = 'The warning threshold must be at most 100 and the deprivation threshold at least 0.';
export const UNKNOWN_RULE_MESSAGE = 'Unknown credit-load rule.';

function levelMinCredits(): Record<AcademicLevel, number> {
  const rules = collegeState.rules.levelProgression;
  return { Freshman: 0, Sophomore: rules.sophomoreCredits, Junior: rules.juniorCredits, Senior: rules.seniorCredits };
}

export function collegeRules(): CollegeRules {
  return {
    levelProgression: { ...collegeState.rules.levelProgression },
    creditLoad: [...MOCK_CREDIT_LOAD].sort((a, b) => a.minGpa - b.minGpa).map((rule) => ({ ...rule })),
    attendance: { ...collegeState.rules.attendance },
  };
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

function saveRules(user: CurrentUser, body: unknown): MockResult {
  const blocked = denied(user, 'college.editRules');
  if (blocked) return blocked;
  const input = (body ?? {}) as Record<string, unknown>;
  const progression = input['levelProgression'] as Record<string, unknown> | undefined;
  const attendance = input['attendance'] as Record<string, unknown> | undefined;
  const creditLoad = input['creditLoad'] as unknown;
  if (!progression && !attendance && creditLoad === undefined) return fail(400, 'validation_error', 'Send at least one part of the rules.');
  const fieldErrors: Record<string, string> = {};
  if (progression) {
    const values = [0, progression['sophomoreCredits'], progression['juniorCredits'], progression['seniorCredits'], progression['graduationCredits']];
    if (!values.every(isNumber) || values.some((value, index) => index > 0 && (value as number) <= (values[index - 1] as number))) fieldErrors['levelProgression'] = PROGRESSION_MESSAGE;
  }
  if (attendance) {
    const warning = attendance['warningPercent'];
    const deprivation = attendance['deprivationPercent'];
    if (isNumber(warning) && isNumber(deprivation) && (warning > 100 || deprivation < 0)) fieldErrors['attendance'] = ATTENDANCE_RANGE_MESSAGE;
    else if (!isNumber(warning) || !isNumber(deprivation) || deprivation >= warning) fieldErrors['attendance'] = ATTENDANCE_MESSAGE;
  }
  if (creditLoad !== undefined) {
    const rows = Array.isArray(creditLoad) ? (creditLoad as Record<string, unknown>[]) : null;
    if (!rows || rows.some((row) => !MOCK_CREDIT_LOAD.some((rule) => rule.ruleID === row?.['ruleID']))) fieldErrors['creditLoad'] = UNKNOWN_RULE_MESSAGE;
    else if (rows.some((row) => !isNumber(row['maxCreditHours']) || !Number.isInteger(row['maxCreditHours']) || (row['maxCreditHours'] as number) < 3 || (row['maxCreditHours'] as number) > 24)) fieldErrors['creditLoad'] = CREDIT_LOAD_MESSAGE;
  }
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', 'Check the highlighted fields.', fieldErrors);
  if (progression) {
    collegeState.rules.levelProgression = {
      sophomoreCredits: progression['sophomoreCredits'] as number, juniorCredits: progression['juniorCredits'] as number,
      seniorCredits: progression['seniorCredits'] as number, graduationCredits: progression['graduationCredits'] as number,
    };
  }
  if (attendance) collegeState.rules.attendance = { warningPercent: attendance['warningPercent'] as number, deprivationPercent: attendance['deprivationPercent'] as number };
  if (Array.isArray(creditLoad)) {
    for (const row of creditLoad as { ruleID: number; maxCreditHours: number }[]) MOCK_CREDIT_LOAD.find((rule) => rule.ruleID === row.ruleID)!.maxCreditHours = row.maxCreditHours;
  }
  return ok(collegeRules());
}

export const mockCollegeAdminHandlers: MockHandler[] = [
  { method: 'GET', urlPattern: /^\/college\/dashboard$/, handle: (request) => asCollegeAdmin(request, (user) => ok(mockCollegeDashboard(user))) },
  { method: 'GET', urlPattern: /^\/college\/students$/, handle: (request) => asCollegeAdmin(request, () => listStudents(request)) },
  { method: 'POST', urlPattern: /^\/college\/students$/, handle: (request) => asCollegeAdmin(request, (user) => createStudent(user, request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/students\/([^/]+)$/,
    handle: (request, [id]) => asCollegeAdmin(request, () => {
      const student = collegeState.students.find((item) => String(item.studentID) === id);
      return student ? ok(studentRecord(student)) : fail(404, 'not_found', 'Student not found.');
    }),
  },
  { method: 'PUT', urlPattern: /^\/college\/students\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateStudent(user, id, request.body)) },
  { method: 'POST', urlPattern: /^\/college\/students\/([^/]+)\/deactivate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setStudentStatus(user, id, false)) },
  { method: 'POST', urlPattern: /^\/college\/students\/([^/]+)\/activate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setStudentStatus(user, id, true)) },
  { method: 'GET', urlPattern: /^\/college\/instructors$/, handle: (request) => asCollegeAdmin(request, () => listInstructors(request)) },
  { method: 'POST', urlPattern: /^\/college\/instructors$/, handle: (request) => asCollegeAdmin(request, (user) => createInstructor(user, request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/instructors\/([^/]+)$/,
    handle: (request, [id]) => asCollegeAdmin(request, () => {
      const instructor = collegeState.instructors.find((item) => String(item.staffID) === id);
      return instructor ? ok(instructorRecord(instructor)) : fail(404, 'not_found', 'Instructor not found.');
    }),
  },
  { method: 'PUT', urlPattern: /^\/college\/instructors\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateInstructor(user, id, request.body)) },
  { method: 'POST', urlPattern: /^\/college\/instructors\/([^/]+)\/deactivate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setInstructorStatus(user, id, false)) },
  { method: 'POST', urlPattern: /^\/college\/instructors\/([^/]+)\/activate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setInstructorStatus(user, id, true)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/lookups\/instructors$/,
    handle: (request) => asCollegeAdmin(request, () => ok(collegeState.instructors.filter((item) => item.status === 'Active').map((item) => ({
      staffID: item.staffID, loginID: item.loginID, nameEn: item.nameEn, departmentID: item.departmentID, departmentName: departmentName(item.departmentID) ?? '',
    })))),
  },
  { method: 'GET', urlPattern: /^\/college\/departments$/, handle: (request) => asCollegeAdmin(request, () => listDepartments(request)) },
  { method: 'POST', urlPattern: /^\/college\/departments$/, handle: (request) => asCollegeAdmin(request, (user) => createDepartment(user, request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/departments\/([^/]+)$/,
    handle: (request, [id]) => asCollegeAdmin(request, () => {
      const dept = findDepartment(id);
      return dept ? ok(departmentRecord(dept)) : fail(404, 'not_found', 'Department not found.');
    }),
  },
  { method: 'PUT', urlPattern: /^\/college\/departments\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateDepartment(user, id, request.body)) },
  { method: 'POST', urlPattern: /^\/college\/departments\/([^/]+)\/deactivate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setDepartmentStatus(user, id, false)) },
  { method: 'POST', urlPattern: /^\/college\/departments\/([^/]+)\/activate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setDepartmentStatus(user, id, true)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/departments\/([^/]+)\/courses$/,
    handle: (request, [id]) => asCollegeAdmin(request, () => {
      const dept = findDepartment(id);
      return dept ? courseTable(request, (course) => course.departmentIDs.includes(dept.departmentID)) : fail(404, 'not_found', 'Department not found.');
    }),
  },
  { method: 'GET', urlPattern: /^\/college\/courses\/summary$/, handle: (request) => asCollegeAdmin(request, () => ok(courseSummary())) },
  {
    method: 'GET',
    urlPattern: /^\/college\/courses$/,
    handle: (request) => asCollegeAdmin(request, () => courseTable(request, (course) => query(request, 'general') !== 'true' || !course.departmentIDs.length)),
  },
  { method: 'POST', urlPattern: /^\/college\/courses$/, handle: (request) => asCollegeAdmin(request, (user) => createCourse(user, request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/courses\/([^/]+)$/,
    handle: (request, [id]) => asCollegeAdmin(request, () => {
      const course = findCourse(id);
      return course ? ok(courseRecord(course)) : fail(404, 'not_found', 'Course not found.');
    }),
  },
  { method: 'PUT', urlPattern: /^\/college\/courses\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateCourse(user, id, request.body)) },
  { method: 'POST', urlPattern: /^\/college\/courses\/([^/]+)\/deactivate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setCourseStatus(user, id, false)) },
  { method: 'POST', urlPattern: /^\/college\/courses\/([^/]+)\/activate$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => setCourseStatus(user, id, true)) },
  {
    method: 'GET',
    urlPattern: /^\/college\/lookups\/courses$/,
    handle: (request) => asCollegeAdmin(request, () => ok(sortByCode(collegeState.courses).map(({ courseID, code, name, level, status }) => ({ courseID, code, name, level, status })))),
  },
  { method: 'GET', urlPattern: /^\/lookups\/rooms$/, handle: (request) => (mockUserFromRequest(request) ? ok(ROOMS.map((room) => ({ ...room }))) : unauthorized()) },
  { method: 'GET', urlPattern: /^\/college\/lookups\/teaching-assistants$/, handle: (request) => asCollegeAdmin(request, () => ok(ASSISTANTS.map((item) => ({ ...item })))) },
  { method: 'GET', urlPattern: /^\/college\/schedule$/, handle: (request) => asCollegeAdmin(request, () => {
    const level = scheduleLevel(request);
    return level ? ok(mockCollegeSchedule(level)) : levelRequired();
  }) },
  { method: 'POST', urlPattern: /^\/college\/schedule\/offerings$/, handle: (request) => asCollegeAdmin(request, (user) => createOffering(user, request.body)) },
  { method: 'PUT', urlPattern: /^\/college\/schedule\/offerings\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateOffering(user, id, request.body)) },
  { method: 'POST', urlPattern: /^\/college\/schedule\/groups$/, handle: (request) => asCollegeAdmin(request, (user) => createGroup(user, request.body)) },
  { method: 'PUT', urlPattern: /^\/college\/schedule\/groups\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => updateGroup(user, id, request.body)) },
  { method: 'DELETE', urlPattern: /^\/college\/schedule\/groups\/([^/]+)$/, handle: (request, [id]) => asCollegeAdmin(request, (user) => deleteGroup(user, id)) },
  { method: 'POST', urlPattern: /^\/college\/schedule\/publish$/, handle: (request) => asCollegeAdmin(request, (user) => publishSchedule(user, request)) },
  { method: 'GET', urlPattern: /^\/college\/registration-period$/, handle: (request) => asCollegeAdmin(request, () => ok(registrationPeriod())) },
  { method: 'PUT', urlPattern: /^\/college\/registration-period$/, handle: (request) => asCollegeAdmin(request, (user) => savePeriod(user, request.body)) },
  { method: 'POST', urlPattern: /^\/college\/registration-period\/close-now$/, handle: (request) => asCollegeAdmin(request, (user) => overridePeriod(user, 'ForcedClosed')) },
  { method: 'POST', urlPattern: /^\/college\/registration-period\/reopen$/, handle: (request) => asCollegeAdmin(request, (user) => overridePeriod(user, 'ForcedOpen')) },
  { method: 'POST', urlPattern: /^\/college\/registration-period\/use-dates$/, handle: (request) => asCollegeAdmin(request, (user) => overridePeriod(user, 'None')) },
  { method: 'GET', urlPattern: /^\/college\/rules$/, handle: (request) => asCollegeAdmin(request, () => ok(collegeRules())) },
  { method: 'PUT', urlPattern: /^\/college\/rules$/, handle: (request) => asCollegeAdmin(request, (user) => saveRules(user, request.body)) },
];
