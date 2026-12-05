import { AcademicLevel, COLLEGE_ADMIN_PERMISSION_KEYS, CollegeLookup, CurrentUser, EntityStatus, PublicationStatus, RegistrationStatus, StatisticsOutcome, UserRole } from '../../../models';
import { MockAccountSource, registerMockAccountSource } from './mock-auth.handlers';
import { FCAI_DEAN, LOCKED_COLLEGE_ADMIN, collegeState, sampleNationalID } from './mock-college-admin-data';
import { mockCollegeDashboard, registrationPeriod } from './mock-college-admin.handlers';
import { mockStatistics } from './mock-college-exams-results';
import { MOCK_USERS, mockPermission } from './mock-data';

const CAIRO = 'Africa/Cairo';

export function cairoDay(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
}

export function cairoInstant(day: string, hours: number, minutes: number): string {
  const [year, month, date] = day.split('-').map(Number);
  const guess = Date.UTC(year, month - 1, date, hours, minutes);
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: CAIRO, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess));
  const get = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  const shown = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(guess - (shown - guess)).toISOString();
}

function cairoAgo(daysAgo: number, hours: number, minutes: number): string {
  return cairoInstant(cairoDay(new Date(Date.now() - daysAgo * 86_400_000)), hours, minutes);
}

interface MockCollegeStats {
  instructors: number;
  courses: number;
  levels: Record<AcademicLevel, number>;
  departments: { departmentID: number; name: string; count: number }[];
  registration: { status: RegistrationStatus; daysUntilChange: number | null } | null;
  unpublishedScheduleLevels: number;
  exams: { midterm: PublicationStatus | null; final: PublicationStatus | null };
  resultsAwaitingApproval: number;
  successRate: { percent: number; assessed: number; passed: number; failed: number } | null;
}

export interface MockUniversityCollege {
  collegeCode: string;
  nameEn: string;
  nameAr: string;
  establishedYear: number;
  status: EntityStatus;
  deanStaffID: number | null;
  stats: MockCollegeStats | null;
}

function success(students: number, percent: number) {
  const assessed = Math.round(students * 0.94);
  const passed = Math.round((assessed * percent) / 100);
  return { percent, assessed, passed, failed: assessed - passed };
}

const departments = (first: number, rows: [string, number][]) => rows.map(([name, count], index) => ({ departmentID: first + index, name, count }));

function staticStats(): Record<string, MockCollegeStats> {
  return {
    EDU: {
      instructors: 118, courses: 164, levels: { Freshman: 960, Sophomore: 880, Junior: 830, Senior: 750 },
      departments: departments(201, [['General Education', 850], ['Basic Education (Primary)', 351], ['Early Childhood (Kindergarten)', 240], ['Physical Education', 139]]),
      registration: { status: 'Open', daysUntilChange: 8 }, unpublishedScheduleLevels: 0, exams: { midterm: 'Draft', final: null }, resultsAwaitingApproval: 3, successRate: success(3420, 86),
    },
    ALS: {
      instructors: 64, courses: 96, levels: { Freshman: 470, Sophomore: 430, Junior: 410, Senior: 370 },
      departments: departments(301, [['English Language', 335], ['German Language', 176], ['Russian Language', 139], ['Italian Language', 130]]),
      registration: { status: 'Open', daysUntilChange: 8 }, unpublishedScheduleLevels: 1, exams: { midterm: 'UnpublishedChanges', final: 'Draft' }, resultsAwaitingApproval: 0, successRate: success(1680, 91),
    },
    SCI: {
      instructors: 132, courses: 178, levels: { Freshman: 600, Sophomore: 550, Junior: 520, Senior: 470 },
      departments: departments(401, [['Mathematics', 194], ['Physics', 176], ['Chemistry', 241], ['Botany', 129], ['Zoology & Entomology', 139], ['Geology', 111]]),
      registration: { status: 'Open', daysUntilChange: 8 }, unpublishedScheduleLevels: 0, exams: { midterm: 'Published', final: 'Published' }, resultsAwaitingApproval: 5, successRate: success(2140, 82),
    },
    TH: {
      instructors: 46, courses: 72, levels: { Freshman: 350, Sophomore: 320, Junior: 310, Senior: 280 },
      departments: departments(501, [['Tourism Studies', 225], ['Hotel Management', 243], ['Tourist Guidance', 122]]),
      registration: null, unpublishedScheduleLevels: 2, exams: { midterm: 'Draft', final: 'Draft' }, resultsAwaitingApproval: 1, successRate: success(1260, 89),
    },
  };
}

function newCollegeStats(): MockCollegeStats {
  return {
    instructors: 0, courses: 0, levels: { Freshman: 0, Sophomore: 0, Junior: 0, Senior: 0 }, departments: [],
    registration: null, unpublishedScheduleLevels: 4, exams: { midterm: null, final: null }, resultsAwaitingApproval: 0, successRate: null,
  };
}

export const FCAI_DEAN_STAFF_ID = 1;

function collegeSeed(): MockUniversityCollege[] {
  const stats = staticStats();
  return [
    { collegeCode: 'FCAI', nameEn: 'Faculty of Computers & Artificial Intelligence', nameAr: 'كلية الحاسبات والذكاء الاصطناعي', establishedYear: 2015, status: 'Active', deanStaffID: FCAI_DEAN_STAFF_ID, stats: null },
    { collegeCode: 'EDU', nameEn: 'Faculty of Education', nameAr: 'كلية التربية', establishedYear: 1995, status: 'Active', deanStaffID: null, stats: stats['EDU'] },
    { collegeCode: 'ALS', nameEn: 'Faculty of Al-Alsun (Languages)', nameAr: 'كلية الألسن', establishedYear: 2011, status: 'Active', deanStaffID: 2201, stats: stats['ALS'] },
    { collegeCode: 'SCI', nameEn: 'Faculty of Science', nameAr: 'كلية العلوم', establishedYear: 2006, status: 'Active', deanStaffID: 2301, stats: stats['SCI'] },
    { collegeCode: 'TH', nameEn: 'Faculty of Tourism & Hotels', nameAr: 'كلية السياحة والفنادق', establishedYear: 2008, status: 'Active', deanStaffID: 2401, stats: stats['TH'] },
  ];
}

export interface MockDeanCandidate {
  staffID: number;
  collegeCode: string;
  nameEn: string;
  status: EntityStatus;
}

const DEAN_CANDIDATES: readonly MockDeanCandidate[] = [
  ...[['Hanan Abdelrahman', 'Walid Shawky', 'Amany Fouad'], ['Nermeen Hassan', 'Tamer Zaki', 'Heba Mansour'], ['Adel Ibrahim', 'Gamal Hosny', 'Reem Saber'], ['Sherine Lotfy', 'Ashraf Naguib', 'Dalia Morsy']].flatMap((names, college) =>
    names.map((nameEn, index) => ({ staffID: 2101 + college * 100 + index, collegeCode: ['EDU', 'ALS', 'SCI', 'TH'][college], nameEn, status: 'Active' as EntityStatus })),
  ),
];

function instructorsOf(collegeCode: string): MockDeanCandidate[] {
  if (collegeCode === 'FCAI') {
    return [
      { staffID: FCAI_DEAN_STAFF_ID, collegeCode, nameEn: FCAI_DEAN, status: 'Active' },
      ...collegeState.instructors.map((item) => ({ staffID: item.staffID, collegeCode, nameEn: item.nameEn, status: item.status })),
    ];
  }
  return DEAN_CANDIDATES.filter((item) => item.collegeCode === collegeCode);
}

export function deanLookup(collegeCode: string): { staffID: number; nameEn: string }[] {
  return instructorsOf(collegeCode)
    .filter((item) => item.status === 'Active')
    .sort((a, b) => a.nameEn.localeCompare(b.nameEn))
    .map(({ staffID, nameEn }) => ({ staffID, nameEn }));
}

export function deanName(college: MockUniversityCollege): string | null {
  return college.deanStaffID === null ? null : instructorsOf(college.collegeCode).find((item) => item.staffID === college.deanStaffID)?.nameEn ?? null;
}

export interface MockActivity {
  type: 'ResultsApproved' | 'ResultsPublished' | 'GradeCorrected';
  courseCode: string;
  occurredAt: string;
}

export interface MockCollegeAdmin {
  adminID: number;
  loginID: string;
  nameEn: string;
  nameAr: string;
  nationalID: string;
  email: string;
  mobile: string;
  collegeCode: string;
  status: EntityStatus;
  lastSignInAt: string | null;
  createdAt: string;
  assignedAt: string;
  activity: MockActivity[];
}

const activity = (rows: [MockActivity['type'], string, number, number, number][]): MockActivity[] =>
  rows.map(([type, courseCode, daysAgo, hours, minutes]) => ({ type, courseCode, occurredAt: cairoAgo(daysAgo, hours, minutes) }));

function adminSeed(): MockCollegeAdmin[] {
  const created = (day: string) => cairoInstant(day, 10, 0);
  return [
    {
      adminID: 202, loginID: 'ADM-FCAI-012', nameEn: 'Sara Adel', nameAr: 'سارة عادل', nationalID: '28806120400318', email: 'sara.adel@hurghada.edu', mobile: '+20 102 884 6031',
      collegeCode: 'FCAI', status: 'Active', lastSignInAt: cairoAgo(0, 9, 12), createdAt: created('2023-09-01'), assignedAt: '2023-09-01',
      activity: activity([['ResultsPublished', 'IS 330', 1, 14, 30], ['ResultsApproved', 'CS 340', 2, 11, 5], ['GradeCorrected', 'MTH 101', 4, 13, 20], ['ResultsPublished', 'STA 201', 6, 10, 45], ['ResultsPublished', 'MTH 101', 9, 12, 10], ['ResultsApproved', 'IS 330', 11, 9, 40]]),
    },
    {
      adminID: 203, loginID: 'ADM-EDU-004', nameEn: 'Mohamed Fathy', nameAr: 'محمد فتحي', nationalID: sampleNationalID(1984, 203, true), email: 'mohamed.fathy@hurghada.edu', mobile: '+20 100 417 2290',
      collegeCode: 'EDU', status: 'Active', lastSignInAt: cairoAgo(0, 8, 40), createdAt: created('2022-02-15'), assignedAt: '2022-02-15',
      activity: activity([['ResultsApproved', 'PSY 210', 1, 12, 15], ['ResultsPublished', 'EDU 120', 3, 10, 0], ['GradeCorrected', 'PSY 210', 7, 11, 30]]),
    },
    {
      adminID: 204, loginID: 'ADM-ALS-007', nameEn: 'Rania Samir', nameAr: 'رانيا سمير', nationalID: sampleNationalID(1986, 204, false), email: 'rania.samir@hurghada.edu', mobile: '+20 101 655 3108',
      collegeCode: 'ALS', status: 'Active', lastSignInAt: cairoAgo(1, 14, 5), createdAt: created('2022-10-10'), assignedAt: '2022-10-10',
      activity: activity([['ResultsPublished', 'RUS 201', 1, 13, 50], ['ResultsApproved', 'ENG 210', 5, 9, 25]]),
    },
    {
      adminID: 205, loginID: 'ADM-SCI-003', nameEn: 'Hossam Galal', nameAr: 'حسام جلال', nationalID: sampleNationalID(1982, 205, true), email: 'hossam.galal@hurghada.edu', mobile: '+20 106 233 9071',
      collegeCode: 'SCI', status: 'Active', lastSignInAt: cairoInstant('2026-10-08', 11, 20), createdAt: created('2021-09-03'), assignedAt: '2021-09-03',
      activity: activity([['ResultsApproved', 'CHM 201', 56, 10, 10], ['GradeCorrected', 'PHY 202', 58, 12, 0], ['ResultsPublished', 'MTH 301', 60, 9, 30], ['ResultsPublished', 'CHM 201', 61, 14, 15]]),
    },
    {
      adminID: 206, loginID: 'ADM-TH-002', nameEn: 'Yasser Amin', nameAr: 'ياسر أمين', nationalID: sampleNationalID(1987, 206, true), email: 'yasser.amin@hurghada.edu', mobile: '+20 111 509 6624',
      collegeCode: 'TH', status: 'Inactive', lastSignInAt: cairoInstant('2026-09-21', 12, 40), createdAt: created('2024-01-12'), assignedAt: '2024-01-12',
      activity: [],
    },
  ];
}

export const UNIVERSITY_ADMIN_PROFILE = {
  loginID: 'ADM-UNI-001',
  nameAr: 'هاني عباس',
  gender: 'Male',
  nationality: 'Egyptian',
  nationalID: '27904150400219',
  createdAt: cairoInstant('2021-07-01', 10, 0),
  contact: { mobile: '+20 100 555 1840', emergencyName: 'Laila Abbas', emergencyPhone: '+20 122 640 1187' },
};

export const universityState = {
  colleges: collegeSeed(),
  admins: adminSeed(),
};

export function resetMockUniversity(): void {
  universityState.colleges = collegeSeed();
  universityState.admins = adminSeed();
}

export const findCollege = (code: string) => universityState.colleges.find((item) => item.collegeCode === code);
export const activeAdminOf = (code: string) => universityState.admins.find((item) => item.collegeCode === code && item.status === 'Active');

export const today = () => cairoDay(new Date());

export interface CollegeNumbers {
  students: number;
  instructors: number;
  courses: number;
  departments: number;
  levels: { level: AcademicLevel; count: number }[];
  generalDivisionCount: number;
  studentsByDepartment: { departmentID: number; name: string; count: number }[];
  registration: { status: RegistrationStatus; daysUntilChange: number | null } | null;
  unpublishedScheduleLevels: number;
  exams: { midterm: PublicationStatus | null; final: PublicationStatus | null };
  resultsAwaitingApproval: number;
  successRate: { percent: number; assessed: number; passed: number; failed: number } | null;
}

const LEVELS: readonly AcademicLevel[] = ['Freshman', 'Sophomore', 'Junior', 'Senior'];
const FCAI_USER: CurrentUser = { loginID: 'ADM-FCAI-012', role: 'CollegeAdmin', personID: 202, nameEn: 'Sara Adel', email: 'sara.adel@hurghada.edu', collegeCode: 'FCAI' };

function fcaiNumbers(): CollegeNumbers {
  const dashboard = mockCollegeDashboard(FCAI_USER);
  const attention = (type: string) => dashboard.needsAttention.find((item) => item.type === type)?.count ?? 0;
  const period = registrationPeriod();
  const statistics = mockStatistics('');
  let successRate: CollegeNumbers['successRate'] = null;
  if (statistics.status === 200) {
    const rows = (statistics.body as { byLevel: StatisticsOutcome[] }).byLevel;
    const assessed = rows.reduce((sum, row) => sum + row.assessed, 0);
    const passed = rows.reduce((sum, row) => sum + row.passed, 0);
    successRate = { percent: assessed ? Math.round((passed / assessed) * 100) : 0, assessed, passed, failed: assessed - passed };
  }
  return {
    students: dashboard.metrics.students,
    instructors: dashboard.metrics.instructors,
    courses: dashboard.metrics.courses,
    departments: dashboard.metrics.departments,
    levels: dashboard.studentsByLevel.map(({ level, count }) => ({ level, count })),
    generalDivisionCount: dashboard.studentsByDepartment.find((row) => row.departmentID === null)?.count ?? 0,
    studentsByDepartment: dashboard.studentsByDepartment
      .filter((row) => row.departmentID !== null)
      .map((row) => ({ departmentID: row.departmentID!, name: row.departmentName ?? '', count: row.count })),
    registration: period.opensAt === null && period.closesAt === null ? null : { status: dashboard.registration.status, daysUntilChange: dashboard.registration.daysUntilChange },
    unpublishedScheduleLevels: attention('SchedulesUnpublished'),
    exams: { midterm: collegeState.examStatus.Midterm, final: collegeState.examStatus.Final },
    resultsAwaitingApproval: attention('ResultsAwaitingApproval'),
    successRate,
  };
}

export function collegeNumbers(college: MockUniversityCollege): CollegeNumbers {
  if (!college.stats) return fcaiNumbers();
  const stats = college.stats;
  const levels = LEVELS.map((level) => ({ level, count: stats.levels[level] }));
  const general = stats.levels.Freshman + stats.levels.Sophomore;
  return {
    students: levels.reduce((sum, row) => sum + row.count, 0),
    instructors: stats.instructors,
    courses: stats.courses,
    departments: stats.departments.length,
    levels,
    generalDivisionCount: general,
    studentsByDepartment: stats.departments.map((row) => ({ ...row })),
    registration: stats.registration ? { ...stats.registration } : null,
    unpublishedScheduleLevels: stats.unpublishedScheduleLevels,
    exams: { ...stats.exams },
    resultsAwaitingApproval: stats.resultsAwaitingApproval,
    successRate: stats.successRate ? { ...stats.successRate } : null,
  };
}

export const newCollegeNumbers = newCollegeStats;

export function enabledPermissions(loginID: string): { enabled: number; total: number } {
  return { enabled: COLLEGE_ADMIN_PERMISSION_KEYS.filter((key) => mockPermission(loginID, key)).length, total: COLLEGE_ADMIN_PERMISSION_KEYS.length };
}

export function mockCollegeLookups(): CollegeLookup[] {
  return universityState.colleges.map(({ collegeCode, nameEn }) => ({ collegeCode, nameEn }));
}

export function nextAdminLoginID(collegeCode: string, otherIDs: readonly string[]): string {
  const prefix = `ADM-${collegeCode}-`;
  const used = [...universityState.admins.map((item) => item.loginID), LOCKED_COLLEGE_ADMIN, ...otherIDs, ...MOCK_USERS.map((item) => item.loginID)];
  const highest = used.filter((id) => id.startsWith(prefix) && /^\d+$/.test(id.slice(prefix.length))).reduce((max, id) => Math.max(max, Number(id.slice(prefix.length))), 0);
  return `${prefix}${String(highest + 1).padStart(3, '0')}`;
}

const accountSource: MockAccountSource = {
  userFor(loginID: string, role: UserRole): CurrentUser | null {
    if (role !== 'CollegeAdmin') return null;
    const admin = universityState.admins.find((item) => item.loginID === loginID);
    return admin ? { loginID, role, personID: admin.adminID, nameEn: admin.nameEn, email: admin.email, collegeCode: admin.collegeCode } : null;
  },
  isInactive(loginID: string, role: UserRole, collegeCode: string | null): boolean {
    if (role !== 'CollegeAdmin') return collegeCode !== null && findCollege(collegeCode)?.status === 'Inactive';
    const admin = universityState.admins.find((item) => item.loginID === loginID);
    const code = admin?.collegeCode ?? /^ADM-([A-Z]+)-/.exec(loginID)?.[1] ?? '';
    return admin?.status === 'Inactive' || findCollege(code)?.status === 'Inactive';
  },
};
registerMockAccountSource(accountSource);
