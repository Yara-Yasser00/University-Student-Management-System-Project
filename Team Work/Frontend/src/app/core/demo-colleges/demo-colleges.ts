import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  CollegeAdminQuery,
  CollegeAdminRecord,
  CollegeAdminRow,
  PagedResult,
  UniversityCollegeCard,
  UniversityCollegeRecord,
  UniversityCollegeRow,
  UniversityDashboard,
  UniversityPermissions,
  UniversityStatistics,
} from '../../models';
import { DEMO_COLLEGE_PROFILES, DemoCollegeProfile, FAILURE_SHIFT, LEVEL_RATE_SHIFT } from './demo-colleges.data';

export const DEMO_COLLEGES = new InjectionToken<boolean>('DEMO_COLLEGES', {
  providedIn: 'root',
  factory: () => environment.demoColleges,
});

const demoRows = new WeakSet<object>();

function mark<T extends object>(row: T): T {
  demoRows.add(row);
  return row;
}

export function isDemoRow(row: object): boolean {
  return demoRows.has(row);
}

export function demoProfile(collegeCode: string): DemoCollegeProfile | undefined {
  return DEMO_COLLEGE_PROFILES.find((profile) => profile.collegeCode === collegeCode);
}

export function demoProfileByAdmin(adminID: string | number): DemoCollegeProfile | undefined {
  return DEMO_COLLEGE_PROFILES.find((profile) => String(profile.admin.adminID) === String(adminID));
}

export function demoStudents(profile: DemoCollegeProfile): number {
  return ACADEMIC_LEVEL_ORDER.reduce((sum, level) => sum + profile.levels[level], 0);
}

const percent = (passed: number, assessed: number) => (assessed > 0 ? Math.round((passed / assessed) * 100) : 0);

export function demoTermResults(profile: DemoCollegeProfile, position: number) {
  const row = profile.terms[Math.max(0, position) % profile.terms.length];
  return { assessed: row.assessed, passed: row.passed, failed: row.assessed - row.passed, percent: percent(row.passed, row.assessed) };
}

function replaces(collegeCode: string, apiStudents: number): DemoCollegeProfile | undefined {
  return apiStudents === 0 ? demoProfile(collegeCode) : undefined;
}

const sum = <T>(items: T[], value: (item: T) => number) => items.reduce((total, item) => total + value(item), 0);

export function mergeDashboard(dashboard: UniversityDashboard, apiCourses: Record<string, number>): UniversityDashboard {
  const replaced: { api: UniversityCollegeCard; profile: DemoCollegeProfile }[] = [];
  const colleges = dashboard.colleges.map((card) => {
    const profile = replaces(card.collegeCode, card.students);
    if (!profile) return card;
    replaced.push({ api: card, profile });
    return mark<UniversityCollegeCard>({
      ...card,
      status: 'Active',
      adminName: profile.admin.nameEn,
      students: demoStudents(profile),
      instructors: profile.instructors,
      departments: profile.departments.length,
      successRate: demoTermResults(profile, 0).percent,
      registrationStatus: profile.registration.status,
    });
  });
  if (!replaced.length) return dashboard;
  const codes = new Set(replaced.map((item) => item.api.collegeCode));
  const t = dashboard.totals;
  return {
    ...dashboard,
    totals: {
      colleges: t.colleges,
      activeColleges: t.activeColleges + replaced.filter((item) => item.api.status !== 'Active').length,
      students: t.students - sum(replaced, (item) => item.api.students) + sum(replaced, (item) => demoStudents(item.profile)),
      instructors: t.instructors - sum(replaced, (item) => item.api.instructors) + sum(replaced, (item) => item.profile.instructors),
      courses: t.courses - sum(replaced, (item) => apiCourses[item.api.collegeCode] ?? 0) + sum(replaced, (item) => item.profile.courses),
    },
    colleges,
    needsAttention: dashboard.needsAttention.filter((item) => item.collegeCode === null || !codes.has(item.collegeCode)),
  };
}

function demoCollegeRow(row: UniversityCollegeRow, profile: DemoCollegeProfile): UniversityCollegeRow {
  return mark<UniversityCollegeRow>({
    ...row,
    deanName: profile.dean.nameEn,
    adminName: profile.admin.nameEn,
    departmentCount: profile.departments.length,
    studentCount: demoStudents(profile),
    status: 'Active',
  });
}

function matchesCollegeSearch(row: UniversityCollegeRow, search: string): boolean {
  const term = search.trim().toLowerCase();
  if (!term) return true;
  return [row.nameEn, row.collegeCode, row.deanName ?? ''].some((text) => text.toLowerCase().includes(term));
}

export function mergeCollegePage(page: PagedResult<UniversityCollegeRow>, all: UniversityCollegeRow[], search: string): PagedResult<UniversityCollegeRow> {
  const replaced = new Map<string, UniversityCollegeRow>();
  for (const row of all) {
    const profile = replaces(row.collegeCode, row.studentCount);
    if (profile) replaced.set(row.collegeCode, demoCollegeRow(row, profile));
  }
  if (!replaced.size) return page;
  const found = new Set(page.items.map((row) => row.collegeCode));
  const items: UniversityCollegeRow[] = [];
  for (const row of all) {
    const sample = replaced.get(row.collegeCode);
    if (sample) {
      if (matchesCollegeSearch(sample, search)) items.push(sample);
    } else if (found.has(row.collegeCode)) {
      items.push(page.items.find((item) => item.collegeCode === row.collegeCode)!);
    }
  }
  for (const row of page.items) if (!replaced.has(row.collegeCode) && !items.includes(row)) items.push(row);
  const removed = page.items.filter((row) => replaced.has(row.collegeCode)).length;
  const added = items.filter((row) => isDemoRow(row)).length;
  return { ...page, items, totalCount: page.totalCount - removed + added };
}

export function mergeCollegeRecord(record: UniversityCollegeRecord): UniversityCollegeRecord {
  const profile = replaces(record.collegeCode, record.metrics.students);
  if (!profile) return record;
  const results = demoTermResults(profile, 0);
  return mark<UniversityCollegeRecord>({
    ...record,
    status: 'Active',
    deanStaffID: profile.dean.staffID,
    deanName: profile.dean.nameEn,
    admin: { adminID: profile.admin.adminID, loginID: profile.admin.loginID, nameEn: profile.admin.nameEn, email: profile.admin.email, mobile: profile.admin.mobile },
    metrics: { students: demoStudents(profile), instructors: profile.instructors, courses: profile.courses, departments: profile.departments.length },
    generalDivisionCount: profile.levels.Freshman + profile.levels.Sophomore,
    studentsByDepartment: profile.departments.map((department) => ({ ...department })),
    studentsByLevel: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, count: profile.levels[level] })),
    termStatus: {
      registration: { ...profile.registration },
      unpublishedScheduleLevels: 0,
      exams: { ...profile.exams },
      resultsAwaitingApproval: 0,
    },
    successRate: { percent: results.percent, assessed: results.assessed, passed: results.passed, failed: results.failed },
  });
}

function replacedColleges(colleges: UniversityCollegeRow[]): { row: UniversityCollegeRow; profile: DemoCollegeProfile }[] {
  return colleges.flatMap((row) => {
    const profile = replaces(row.collegeCode, row.studentCount);
    return profile ? [{ row, profile }] : [];
  });
}

function matchesAdminQuery(row: CollegeAdminRow, query: CollegeAdminQuery): boolean {
  const term = query.search?.trim().toLowerCase() ?? '';
  if (term && ![row.nameEn, row.loginID, row.email].some((text) => text.toLowerCase().includes(term))) return false;
  if (query.collegeCode && row.collegeCode !== query.collegeCode) return false;
  if (query.status && row.status !== query.status) return false;
  return true;
}

export function mergeAdminPage(page: PagedResult<CollegeAdminRow>, colleges: UniversityCollegeRow[], query: CollegeAdminQuery): PagedResult<CollegeAdminRow> {
  const replaced = replacedColleges(colleges);
  if (!replaced.length) return page;
  const codes = new Set(replaced.map((item) => item.row.collegeCode));
  const kept = page.items.filter((row) => !codes.has(row.collegeCode));
  const samples = replaced
    .map(({ row, profile }) =>
      mark<CollegeAdminRow>({
        adminID: profile.admin.adminID,
        loginID: profile.admin.loginID,
        nameEn: profile.admin.nameEn,
        collegeCode: row.collegeCode,
        collegeNameEn: row.nameEn,
        email: profile.admin.email,
        mobile: profile.admin.mobile,
        lastSignInAt: profile.admin.lastSignInAt,
        status: 'Active',
      }),
    )
    .filter((row) => matchesAdminQuery(row, query));
  const items = [...kept, ...samples].sort((a, b) => (a.loginID < b.loginID ? -1 : a.loginID > b.loginID ? 1 : 0));
  return { ...page, items, totalCount: page.totalCount - (page.items.length - kept.length) + samples.length };
}

export function demoAdminRecord(adminID: string | number, colleges: UniversityCollegeRow[], permissions: UniversityPermissions): CollegeAdminRecord | null {
  const profile = demoProfileByAdmin(adminID);
  const college = profile && replacedColleges(colleges).find((item) => item.profile === profile)?.row;
  if (!profile || !college) return null;
  const summary = permissions.summary.find((item) => item.role === 'CollegeAdmin') ?? { enabled: 0, total: 0 };
  const a = profile.admin;
  return mark<CollegeAdminRecord>({
    adminID: a.adminID,
    loginID: a.loginID,
    nameEn: a.nameEn,
    nameAr: a.nameAr,
    email: a.email,
    mobile: a.mobile,
    status: 'Active',
    createdAt: a.createdAt,
    lastSignInAt: a.lastSignInAt,
    college: {
      collegeCode: college.collegeCode,
      nameEn: college.nameEn,
      deanName: profile.dean.nameEn,
      students: demoStudents(profile),
      instructors: profile.instructors,
      departments: profile.departments.length,
    },
    permissions: { enabled: summary.enabled, total: summary.total },
    recentActivity: a.recentActivity.map((item) => ({ ...item })),
  });
}

const clampRate = (rate: number) => Math.min(92, Math.max(70, rate));

export function mergeStatistics(stats: UniversityStatistics, position: number): UniversityStatistics {
  const replaced: { api: UniversityStatistics['byCollege'][number]; profile: DemoCollegeProfile }[] = [];
  const byCollege = stats.byCollege.map((row) => {
    const profile = replaces(row.collegeCode, row.students);
    if (!profile) return row;
    replaced.push({ api: row, profile });
    const results = demoTermResults(profile, position);
    return { ...row, students: demoStudents(profile), assessed: results.assessed, passed: results.passed, failed: results.failed, successRate: results.percent };
  });
  if (!replaced.length) return stats;
  const codes = new Set(replaced.map((item) => item.api.collegeCode));

  const assessed = stats.totals.assessed - sum(replaced, (item) => item.api.assessed) + sum(replaced, (item) => demoTermResults(item.profile, position).assessed);
  const passed = stats.totals.passed - sum(replaced, (item) => item.api.passed) + sum(replaced, (item) => demoTermResults(item.profile, position).passed);

  const byLevel = stats.byLevel.map((row) => {
    const level = row.level as AcademicLevel;
    const sampleStudents = sum(replaced, (item) => item.profile.levels[level]);
    const students = row.students + sampleStudents;
    const weighted = row.successRate * row.students + sum(replaced, (item) => clampRate(demoTermResults(item.profile, position).percent + LEVEL_RATE_SHIFT[level]) * item.profile.levels[level]);
    return { ...row, students, successRate: students > 0 ? Math.round(weighted / students) : row.successRate };
  });

  const topFailureCourses = stats.topFailureCourses.filter((row) => !codes.has(row.collegeCode));
  const shift = FAILURE_SHIFT[Math.max(0, position) % FAILURE_SHIFT.length];
  const samples = replaced
    .flatMap(({ api, profile }) => profile.failureCourses.map((course) => ({ collegeCode: api.collegeCode, collegeNameEn: api.collegeNameEn, courseCode: course.courseCode, courseName: course.courseName, failureRate: course.failureRate + shift })))
    .sort((a, b) => b.failureRate - a.failureRate);
  for (const sample of samples) {
    const index = topFailureCourses.findIndex((row) => row.failureRate < sample.failureRate);
    topFailureCourses.splice(index === -1 ? topFailureCourses.length : index, 0, sample);
  }

  return {
    ...stats,
    totals: { assessed, passed, failed: assessed - passed, successRate: percent(passed, assessed) },
    byCollege,
    byLevel,
    topFailureCourses: topFailureCourses.slice(0, 10),
  };
}
