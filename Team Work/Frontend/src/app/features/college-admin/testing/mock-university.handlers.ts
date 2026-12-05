import { HttpRequest } from '@angular/common/http';
import { CollegeAdminRecord, CollegeAdminRow, CurrentUser, UniversityAdminProfile, UniversityCollegeRecord, UniversityCollegeRow, UniversityDashboard } from '../../../models';
import { MOCK_INACTIVE_IDS, mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import {
  NAME_ENGLISH_LETTERS_MESSAGE,
  NATIONAL_ID_INVALID_MESSAGE,
  NATIONAL_ID_REQUIRED_MESSAGE,
  NATIONAL_ID_TAKEN_MESSAGE,
  BodySpec,
  isValidNationalID,
  nextEmail,
  saveCollegeAdminContact,
  savedAdminContact,
  temporaryPassword,
  unreadableBody,
  usedNationalIDs,
} from './mock-college-admin.handlers';
import { MOCK_CURRENT_TERM, MOCK_USERS, mockMaskedNationalID } from './mock-data';
import { MockHandler, MockResult, fail, ok } from './mock-http';
import {
  MockCollegeAdmin,
  MockUniversityCollege,
  UNIVERSITY_ADMIN_PROFILE,
  activeAdminOf,
  collegeNumbers,
  deanLookup,
  deanName,
  enabledPermissions,
  findCollege,
  newCollegeNumbers,
  nextAdminLoginID,
  today,
  universityState,
} from './mock-university-data';

export const COLLEGE_REQUIRED_MESSAGE = 'College name, code and dean are required.';
export const ARABIC_NAME_MESSAGE = 'Enter the Arabic name.';
export const YEAR_MESSAGE = 'Enter a 4-digit year, not in the future.';
export const ACTIVE_ADMIN_MESSAGE = 'Choose an active College Admin.';
export const DEAN_MESSAGE = 'The dean must be an active instructor of this college.';
export const codeTakenMessage = (code: string) => `The code ${code} is already used by another college.`;
export const ADMIN_REQUIRED_MESSAGE = 'English name and mobile are required.';
export const CHOOSE_COLLEGE_MESSAGE = 'Choose a college.';
export const collegeHasAdminMessage = (college: string, admin: string) => `${college} already has an active College Admin (${admin}). Deactivate or move them first.`;
const CHECK_FIELDS = 'Check the highlighted fields.';

export function asUniversityAdmin(request: HttpRequest<unknown>, run: (user: CurrentUser) => MockResult): MockResult {
  const user = mockUserFromRequest(request);
  if (!user) return unauthorized();
  if (user.role !== 'UniversityAdmin') return fail(403, 'forbidden', 'University Admins only.');
  return run(user);
}

const query = (request: HttpRequest<unknown>, key: string) => request.params.get(key) ?? new URL(request.urlWithParams, 'http://mock').searchParams.get(key) ?? '';
const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);
const numberOrNull = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function page<T>(items: T[], request: HttpRequest<unknown>) {
  const pageSize = Math.min(200, Math.max(1, Number(query(request, 'pageSize')) || 10));
  const pageNumber = Math.max(1, Number(query(request, 'page')) || 1);
  return { items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize), page: pageNumber, pageSize, totalCount: items.length };
}

const byCode = <T extends { collegeCode: string }>(items: T[]) => [...items].sort((a, b) => a.collegeCode.localeCompare(b.collegeCode));
const numbersOf = (college: MockUniversityCollege) => collegeNumbers(college);

export function mockUniversityDashboard(user: CurrentUser): UniversityDashboard {
  const colleges = byCode(universityState.colleges).map((college) => ({ college, numbers: numbersOf(college), admin: activeAdminOf(college.collegeCode) }));
  const sum = (pick: (numbers: ReturnType<typeof numbersOf>) => number) => colleges.reduce((total, item) => total + pick(item.numbers), 0);
  const active = colleges.filter((item) => item.college.status === 'Active');
  const needsAttention: UniversityDashboard['needsAttention'] = [
    ...active.filter((item) => !item.admin).map((item) => ({ type: 'CollegeWithoutAdmin' as const, collegeCode: item.college.collegeCode, count: null, message: `${item.college.nameEn} has no active College Admin` })),
    ...active.filter((item) => item.numbers.resultsAwaitingApproval > 0).map((item) => ({ type: 'ResultsAwaitingApproval' as const, collegeCode: item.college.collegeCode, count: item.numbers.resultsAwaitingApproval, message: `${item.college.nameEn}: course results waiting for approval` })),
    ...active.filter((item) => item.numbers.unpublishedScheduleLevels > 0).map((item) => ({ type: 'SchedulesUnpublished' as const, collegeCode: item.college.collegeCode, count: item.numbers.unpublishedScheduleLevels, message: `${item.college.nameEn}: level schedules not published` })),
    ...colleges.filter((item) => item.college.status === 'Inactive').map((item) => ({ type: 'CollegeDeactivated' as const, collegeCode: item.college.collegeCode, count: null, message: `${item.college.nameEn} is deactivated` })),
  ];
  return {
    admin: { nameEn: user.nameEn },
    term: { academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName },
    totals: {
      colleges: colleges.length,
      activeColleges: active.length,
      students: sum((numbers) => numbers.students),
      instructors: sum((numbers) => numbers.instructors),
      courses: sum((numbers) => numbers.courses),
    },
    colleges: colleges.map(({ college, numbers, admin }) => ({
      collegeCode: college.collegeCode,
      nameEn: college.nameEn,
      status: college.status,
      adminName: admin?.nameEn ?? null,
      students: numbers.students,
      instructors: numbers.instructors,
      departments: numbers.departments,
      successRate: numbers.successRate?.percent ?? null,
      registrationStatus: numbers.registration?.status ?? null,
    })),
    needsAttention,
  };
}

export function collegeRecord(college: MockUniversityCollege): UniversityCollegeRecord {
  const numbers = numbersOf(college);
  const admin = activeAdminOf(college.collegeCode);
  return {
    collegeCode: college.collegeCode,
    nameEn: college.nameEn,
    nameAr: college.nameAr,
    establishedYear: college.establishedYear,
    status: college.status,
    deanStaffID: college.deanStaffID,
    deanName: deanName(college),
    admin: admin ? { adminID: admin.adminID, loginID: admin.loginID, nameEn: admin.nameEn, email: admin.email, mobile: admin.mobile } : null,
    metrics: { students: numbers.students, instructors: numbers.instructors, courses: numbers.courses, departments: numbers.departments },
    generalDivisionCount: numbers.generalDivisionCount,
    studentsByDepartment: numbers.studentsByDepartment,
    studentsByLevel: numbers.levels,
    termStatus: {
      registration: numbers.registration,
      unpublishedScheduleLevels: numbers.unpublishedScheduleLevels,
      exams: numbers.exams,
      resultsAwaitingApproval: numbers.resultsAwaitingApproval,
    },
    successRate: numbers.successRate,
  };
}

function listColleges(request: HttpRequest<unknown>): MockResult {
  const search = query(request, 'search').trim().toLowerCase();
  const items: UniversityCollegeRow[] = byCode(universityState.colleges)
    .filter((college) => !search || `${college.nameEn} ${college.collegeCode} ${deanName(college) ?? ''}`.toLowerCase().includes(search))
    .map((college) => {
      const numbers = numbersOf(college);
      return {
        collegeCode: college.collegeCode,
        nameEn: college.nameEn,
        deanName: deanName(college),
        adminName: activeAdminOf(college.collegeCode)?.nameEn ?? null,
        departmentCount: numbers.departments,
        studentCount: numbers.students,
        status: college.status,
      };
    });
  return ok(page(items, request));
}

const COLLEGE_BODY: BodySpec = { texts: ['collegeCode', 'nameEn', 'nameAr'], numbers: ['establishedYear', 'deanStaffID', 'adminID'] };

function collegeFieldErrors(input: Record<string, unknown>, fieldErrors: Record<string, string>): void {
  if (!text(input['nameEn'])) fieldErrors['nameEn'] = COLLEGE_REQUIRED_MESSAGE;
  if (!text(input['nameAr'])) fieldErrors['nameAr'] = ARABIC_NAME_MESSAGE;
  const year = numberOrNull(input['establishedYear']);
  if (year === null || !Number.isInteger(year) || year < 1000 || year > new Date().getFullYear()) fieldErrors['establishedYear'] = YEAR_MESSAGE;
  const adminID = numberOrNull(input['adminID']);
  if (adminID !== null && !universityState.admins.some((item) => item.adminID === adminID && item.status === 'Active')) fieldErrors['adminID'] = ACTIVE_ADMIN_MESSAGE;
}

function assignAdmin(collegeCode: string, adminID: number | null): void {
  const current = activeAdminOf(collegeCode);
  if (adminID === null) {
    if (current) current.status = 'Inactive';
    return;
  }
  if (current?.adminID === adminID) return;
  if (current) current.status = 'Inactive';
  const admin = universityState.admins.find((item) => item.adminID === adminID)!;
  admin.collegeCode = collegeCode;
  admin.assignedAt = today();
}

function createCollege(body: unknown): MockResult {
  const unreadable = unreadableBody(body, COLLEGE_BODY);
  if (unreadable) return unreadable;
  const input = (body ?? {}) as Record<string, unknown>;
  const code = text(input['collegeCode'])?.toUpperCase() ?? null;
  const fieldErrors: Record<string, string> = {};
  if (!code) fieldErrors['collegeCode'] = COLLEGE_REQUIRED_MESSAGE;
  collegeFieldErrors(input, fieldErrors);
  if (code && findCollege(code)) fieldErrors['collegeCode'] = codeTakenMessage(code);
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', CHECK_FIELDS, fieldErrors);
  const college: MockUniversityCollege = {
    collegeCode: code!,
    nameEn: text(input['nameEn'])!,
    nameAr: text(input['nameAr'])!,
    establishedYear: input['establishedYear'] as number,
    status: 'Active',
    deanStaffID: null,
    stats: newCollegeNumbers(),
  };
  universityState.colleges.push(college);
  const adminID = numberOrNull(input['adminID']);
  if (adminID !== null) assignAdmin(college.collegeCode, adminID);
  return ok(collegeRecord(college), 201);
}

function updateCollege(code: string, body: unknown): MockResult {
  const unreadable = unreadableBody(body, COLLEGE_BODY);
  if (unreadable) return unreadable;
  const college = findCollege(code);
  if (!college) return fail(404, 'not_found', 'College not found.');
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  collegeFieldErrors(input, fieldErrors);
  const deanStaffID = numberOrNull(input['deanStaffID']);
  if (deanStaffID !== null && !deanLookup(college.collegeCode).some((item) => item.staffID === deanStaffID)) fieldErrors['deanStaffID'] = DEAN_MESSAGE;
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', CHECK_FIELDS, fieldErrors);
  Object.assign(college, { nameEn: text(input['nameEn'])!, nameAr: text(input['nameAr'])!, establishedYear: input['establishedYear'] as number, deanStaffID });
  assignAdmin(college.collegeCode, numberOrNull(input['adminID']));
  return ok(collegeRecord(college));
}

function setCollegeStatus(code: string, active: boolean): MockResult {
  const college = findCollege(code);
  if (!college) return fail(404, 'not_found', 'College not found.');
  college.status = active ? 'Active' : 'Inactive';
  return ok(null, 204);
}

const collegeName = (code: string) => findCollege(code)?.nameEn ?? code;

function adminRow(admin: MockCollegeAdmin): CollegeAdminRow {
  return {
    adminID: admin.adminID,
    loginID: admin.loginID,
    nameEn: admin.nameEn,
    collegeCode: admin.collegeCode,
    collegeNameEn: collegeName(admin.collegeCode),
    email: admin.email,
    mobile: admin.mobile,
    lastSignInAt: admin.lastSignInAt,
    status: admin.status,
  };
}

export function adminRecord(admin: MockCollegeAdmin): CollegeAdminRecord {
  const college = findCollege(admin.collegeCode)!;
  const numbers = numbersOf(college);
  return {
    adminID: admin.adminID,
    loginID: admin.loginID,
    nameEn: admin.nameEn,
    nameAr: admin.nameAr,
    email: admin.email,
    mobile: admin.mobile,
    status: admin.status,
    createdAt: admin.createdAt,
    lastSignInAt: admin.lastSignInAt,
    college: { collegeCode: college.collegeCode, nameEn: college.nameEn, deanName: deanName(college), students: numbers.students, instructors: numbers.instructors, departments: numbers.departments },
    permissions: enabledPermissions(admin.loginID),
    recentActivity: [...admin.activity].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 5).map((item) => ({ ...item })),
  };
}

function listAdmins(request: HttpRequest<unknown>): MockResult {
  const search = query(request, 'search').trim().toLowerCase();
  const collegeCode = query(request, 'collegeCode');
  const status = query(request, 'status');
  const items = universityState.admins
    .filter((item) => !search || `${item.nameEn} ${item.loginID} ${item.email}`.toLowerCase().includes(search))
    .filter((item) => !collegeCode || item.collegeCode === collegeCode)
    .filter((item) => !status || item.status === status)
    .sort((a, b) => a.loginID.localeCompare(b.loginID))
    .map(adminRow);
  return ok(page(items, request));
}

const ADMIN_BODY: BodySpec = { texts: ['nameEn', 'nameAr', 'nationalID', 'mobile', 'collegeCode'] };

function adminFieldErrors(input: Record<string, unknown>, creating: boolean): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  const nameEn = text(input['nameEn']);
  if (!nameEn) fieldErrors['nameEn'] = ADMIN_REQUIRED_MESSAGE;
  else if (creating && !/[a-z]/i.test(nameEn)) fieldErrors['nameEn'] = NAME_ENGLISH_LETTERS_MESSAGE;
  if (!text(input['mobile'])) fieldErrors['mobile'] = ADMIN_REQUIRED_MESSAGE;
  if (!text(input['nameAr'])) fieldErrors['nameAr'] = ARABIC_NAME_MESSAGE;
  const code = text(input['collegeCode']);
  if (!code || !findCollege(code)) fieldErrors['collegeCode'] = CHOOSE_COLLEGE_MESSAGE;
  if (creating) {
    const nationalID = text(input['nationalID']);
    if (!nationalID) fieldErrors['nationalID'] = NATIONAL_ID_REQUIRED_MESSAGE;
    else if (!isValidNationalID(nationalID)) fieldErrors['nationalID'] = NATIONAL_ID_INVALID_MESSAGE;
  }
  return fieldErrors;
}

function collegeHasAdmin(code: string, adminID: number | null): MockResult | null {
  const holder = activeAdminOf(code);
  if (!holder || holder.adminID === adminID) return null;
  const message = collegeHasAdminMessage(collegeName(code), holder.nameEn);
  return fail(409, 'college_has_admin', message, { collegeCode: message });
}

function createAdmin(body: unknown): MockResult {
  const unreadable = unreadableBody(body, ADMIN_BODY);
  if (unreadable) return unreadable;
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors = adminFieldErrors(input, true);
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', CHECK_FIELDS, fieldErrors);
  const code = text(input['collegeCode'])!;
  const taken = collegeHasAdmin(code, null);
  if (taken) return taken;
  const nationalID = text(input['nationalID'])!;
  if (usedNationalIDs().has(nationalID) || universityState.admins.some((item) => item.nationalID === nationalID) || nationalID === UNIVERSITY_ADMIN_PROFILE.nationalID) {
    return fail(409, 'national_id_taken', NATIONAL_ID_TAKEN_MESSAGE, { nationalID: NATIONAL_ID_TAKEN_MESSAGE });
  }
  const nameEn = text(input['nameEn'])!;
  const admin: MockCollegeAdmin = {
    adminID: Math.max(...universityState.admins.map((item) => item.adminID), 206) + 1,
    loginID: nextAdminLoginID(code, MOCK_INACTIVE_IDS),
    nameEn,
    nameAr: text(input['nameAr'])!,
    nationalID,
    email: nextEmail(nameEn, universityState.admins.map((item) => item.email)),
    mobile: text(input['mobile'])!,
    collegeCode: code,
    status: 'Active',
    lastSignInAt: null,
    createdAt: new Date().toISOString(),
    assignedAt: today(),
    activity: [],
  };
  universityState.admins.push(admin);
  return ok({ ...adminRecord(admin), loginID: admin.loginID, email: admin.email, temporaryPassword: temporaryPassword() }, 201);
}

function updateAdmin(id: string, body: unknown): MockResult {
  const unreadable = unreadableBody(body, ADMIN_BODY);
  if (unreadable) return unreadable;
  const admin = universityState.admins.find((item) => String(item.adminID) === id);
  if (!admin) return fail(404, 'not_found', 'College Admin not found.');
  const input = (body ?? {}) as Record<string, unknown>;
  const fieldErrors = adminFieldErrors(input, false);
  if (Object.keys(fieldErrors).length) return fail(400, 'validation_error', CHECK_FIELDS, fieldErrors);
  const code = text(input['collegeCode'])!;
  if (admin.status === 'Active') {
    const taken = collegeHasAdmin(code, admin.adminID);
    if (taken) return taken;
  }
  if (code !== admin.collegeCode) admin.assignedAt = today();
  Object.assign(admin, { nameEn: text(input['nameEn'])!, nameAr: text(input['nameAr'])!, mobile: text(input['mobile'])!, collegeCode: code });
  return ok(adminRecord(admin));
}

function setAdminStatus(id: string, active: boolean): MockResult {
  const admin = universityState.admins.find((item) => String(item.adminID) === id);
  if (!admin) return fail(404, 'not_found', 'College Admin not found.');
  if (active) {
    const holder = activeAdminOf(admin.collegeCode);
    if (holder && holder.adminID !== admin.adminID) return fail(409, 'college_has_admin', collegeHasAdminMessage(collegeName(admin.collegeCode), holder.nameEn));
  }
  admin.status = active ? 'Active' : 'Inactive';
  return ok(null, 204);
}

export function mockUniversityAdminProfile(user: CurrentUser): UniversityAdminProfile {
  const contact = savedAdminContact(user.loginID) ?? UNIVERSITY_ADMIN_PROFILE.contact;
  const known = MOCK_USERS.some((item) => item.loginID === user.loginID);
  return {
    role: 'UniversityAdmin',
    loginID: user.loginID,
    nameEn: user.nameEn,
    nameAr: known ? UNIVERSITY_ADMIN_PROFILE.nameAr : '',
    email: user.email || 'demo.admin@hurghada.edu',
    gender: UNIVERSITY_ADMIN_PROFILE.gender,
    nationality: UNIVERSITY_ADMIN_PROFILE.nationality,
    nationalIDMasked: mockMaskedNationalID(UNIVERSITY_ADMIN_PROFILE.nationalID),
    mobile: contact.mobile,
    emergencyName: contact.emergencyName,
    emergencyPhone: contact.emergencyPhone,
    status: 'Active',
    createdAt: UNIVERSITY_ADMIN_PROFILE.createdAt,
  };
}

export const saveUniversityAdminContact = saveCollegeAdminContact;

export const mockUniversityHandlers: MockHandler[] = [
  { method: 'GET', urlPattern: /^\/university\/dashboard$/, handle: (request) => asUniversityAdmin(request, (user) => ok(mockUniversityDashboard(user))) },
  { method: 'GET', urlPattern: /^\/university\/colleges$/, handle: (request) => asUniversityAdmin(request, () => listColleges(request)) },
  { method: 'POST', urlPattern: /^\/university\/colleges$/, handle: (request) => asUniversityAdmin(request, () => createCollege(request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/university\/colleges\/([^/]+)$/,
    handle: (request, [code]) => asUniversityAdmin(request, () => {
      const college = findCollege(decodeURIComponent(code));
      return college ? ok(collegeRecord(college)) : fail(404, 'not_found', 'College not found.');
    }),
  },
  { method: 'PUT', urlPattern: /^\/university\/colleges\/([^/]+)$/, handle: (request, [code]) => asUniversityAdmin(request, () => updateCollege(decodeURIComponent(code), request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/university\/colleges\/([^/]+)\/instructors$/,
    handle: (request, [code]) => asUniversityAdmin(request, () => (findCollege(decodeURIComponent(code)) ? ok(deanLookup(decodeURIComponent(code))) : fail(404, 'not_found', 'College not found.'))),
  },
  { method: 'POST', urlPattern: /^\/university\/colleges\/([^/]+)\/deactivate$/, handle: (request, [code]) => asUniversityAdmin(request, () => setCollegeStatus(decodeURIComponent(code), false)) },
  { method: 'POST', urlPattern: /^\/university\/colleges\/([^/]+)\/activate$/, handle: (request, [code]) => asUniversityAdmin(request, () => setCollegeStatus(decodeURIComponent(code), true)) },
  { method: 'GET', urlPattern: /^\/university\/college-admins$/, handle: (request) => asUniversityAdmin(request, () => listAdmins(request)) },
  { method: 'POST', urlPattern: /^\/university\/college-admins$/, handle: (request) => asUniversityAdmin(request, () => createAdmin(request.body)) },
  {
    method: 'GET',
    urlPattern: /^\/university\/college-admins\/([^/]+)$/,
    handle: (request, [id]) => asUniversityAdmin(request, () => {
      const admin = universityState.admins.find((item) => String(item.adminID) === id);
      return admin ? ok(adminRecord(admin)) : fail(404, 'not_found', 'College Admin not found.');
    }),
  },
  { method: 'PUT', urlPattern: /^\/university\/college-admins\/([^/]+)$/, handle: (request, [id]) => asUniversityAdmin(request, () => updateAdmin(id, request.body)) },
  { method: 'POST', urlPattern: /^\/university\/college-admins\/([^/]+)\/deactivate$/, handle: (request, [id]) => asUniversityAdmin(request, () => setAdminStatus(id, false)) },
  { method: 'POST', urlPattern: /^\/university\/college-admins\/([^/]+)\/activate$/, handle: (request, [id]) => asUniversityAdmin(request, () => setAdminStatus(id, true)) },
];
