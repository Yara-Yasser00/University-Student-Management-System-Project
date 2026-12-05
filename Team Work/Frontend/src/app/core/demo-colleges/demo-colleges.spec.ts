import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom, of } from 'rxjs';
import { UniversityAdminService } from '../../features/university-admin/university-admin.service';
import {
  ACADEMIC_LEVEL_ORDER,
  CollegeAdminRow,
  PagedResult,
  UniversityCollegeRecord,
  UniversityCollegeRow,
  UniversityDashboard,
  UniversityPermissions,
  UniversityStatistics,
} from '../../models';
import { ApiClient } from '../api/api-client';
import { DEMO_COLLEGE_PROFILES } from './demo-colleges.data';
import {
  DEMO_COLLEGES,
  demoAdminRecord,
  demoStudents,
  demoTermResults,
  isDemoRow,
  mergeAdminPage,
  mergeCollegePage,
  mergeCollegeRecord,
  mergeDashboard,
  mergeStatistics,
} from './demo-colleges';

const NAMES: Record<string, string> = {
  ALS: 'Faculty of Al-Alsun (Languages)',
  EDU: 'Faculty of Education',
  FCAI: 'Faculty of Computers & Artificial Intelligence',
  SCI: 'Faculty of Science',
  TH: 'Faculty of Tourism & Hotels',
};
const CODES = ['ALS', 'EDU', 'FCAI', 'SCI', 'TH'];
const FCAI_COURSES = 41;

function apiDashboard(): UniversityDashboard {
  return {
    admin: { nameEn: 'Hany Abbas' },
    term: { academicYear: '2026/2027', termName: 'First' },
    totals: { colleges: 5, activeColleges: 1, students: 120, instructors: 9, courses: FCAI_COURSES + 3 },
    colleges: CODES.map((code) =>
      code === 'FCAI'
        ? { collegeCode: code, nameEn: NAMES[code], status: 'Active', adminName: 'Sara Adel', students: 120, instructors: 9, departments: 3, successRate: 79, registrationStatus: 'Open' }
        : { collegeCode: code, nameEn: NAMES[code], status: 'Inactive', adminName: null, students: 0, instructors: 0, departments: 0, successRate: null, registrationStatus: null },
    ),
    needsAttention: [
      { type: 'ResultsAwaitingApproval', collegeCode: 'FCAI', count: 2, message: 'FCAI: course results waiting for approval' },
      ...CODES.filter((code) => code !== 'FCAI').map((code) => ({ type: 'CollegeDeactivated' as const, collegeCode: code, count: null, message: `${NAMES[code]} is deactivated` })),
    ],
  };
}

function apiRecord(code: string): UniversityCollegeRecord {
  const fcai = code === 'FCAI';
  return {
    collegeCode: code,
    nameEn: NAMES[code],
    nameAr: 'كلية',
    establishedYear: 2010,
    status: fcai ? 'Active' : 'Inactive',
    deanStaffID: null,
    deanName: null,
    admin: null,
    metrics: { students: fcai ? 120 : 0, instructors: fcai ? 9 : 0, courses: fcai ? FCAI_COURSES : code === 'ALS' ? 3 : 0, departments: fcai ? 3 : 0 },
    generalDivisionCount: fcai ? 70 : 0,
    studentsByDepartment: fcai ? [{ departmentID: 1, name: 'Computer Science', count: 50 }] : [],
    studentsByLevel: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, count: fcai ? 30 : 0 })),
    termStatus: { registration: null, unpublishedScheduleLevels: 0, exams: { midterm: null, final: null }, resultsAwaitingApproval: 0 },
    successRate: null,
  };
}

function apiColleges(): PagedResult<UniversityCollegeRow> {
  const items = CODES.map((code) => ({
    collegeCode: code,
    nameEn: NAMES[code],
    deanName: code === 'FCAI' ? 'Khaled Mahmoud' : null,
    adminName: code === 'FCAI' ? 'Sara Adel' : null,
    departmentCount: code === 'FCAI' ? 3 : 0,
    studentCount: code === 'FCAI' ? 120 : 0,
    status: code === 'FCAI' ? ('Active' as const) : ('Inactive' as const),
  }));
  return { items, page: 1, pageSize: 200, totalCount: items.length };
}

function apiAdmins(): PagedResult<CollegeAdminRow> {
  const items: CollegeAdminRow[] = [
    { adminID: 1, loginID: 'ADM-ALS-001', nameEn: 'Old Admin', collegeCode: 'ALS', collegeNameEn: NAMES['ALS'], email: 'old.admin@hurghada.edu', mobile: '+20 100 000 0000', lastSignInAt: null, status: 'Inactive' },
    { adminID: 2, loginID: 'ADM-FCAI-012', nameEn: 'Sara Adel', collegeCode: 'FCAI', collegeNameEn: NAMES['FCAI'], email: 'sara.adel@hurghada.edu', mobile: '+20 102 884 6031', lastSignInAt: null, status: 'Active' },
  ];
  return { items, page: 1, pageSize: 200, totalCount: items.length };
}

const PERMISSIONS: UniversityPermissions = {
  permissions: [],
  summary: [
    { role: 'Student', enabled: 8, total: 9 },
    { role: 'Instructor', enabled: 7, total: 7 },
    { role: 'CollegeAdmin', enabled: 13, total: 14 },
  ],
};

const TERMS = [
  { termID: 30, academicYear: '2025/2026', termName: 'Second' as const, isCurrent: false },
  { termID: 20, academicYear: '2025/2026', termName: 'First' as const, isCurrent: false },
  { termID: 10, academicYear: '2024/2025', termName: 'Second' as const, isCurrent: false },
];

function apiStatistics(termID = 30): UniversityStatistics {
  const term = TERMS.find((item) => item.termID === termID)!;
  return {
    term: { termID: term.termID, academicYear: term.academicYear, termName: term.termName },
    totals: { assessed: 110, passed: 88, failed: 22, successRate: 80 },
    byCollege: CODES.map((code) =>
      code === 'FCAI'
        ? { collegeCode: code, collegeNameEn: NAMES[code], students: 120, assessed: 110, passed: 88, failed: 22, successRate: 80 }
        : { collegeCode: code, collegeNameEn: NAMES[code], students: 0, assessed: 0, passed: 0, failed: 0, successRate: 0 },
    ),
    byLevel: ACADEMIC_LEVEL_ORDER.map((level) => ({ level, students: 30, successRate: 80 })),
    topFailureCourses: [
      { collegeCode: 'FCAI', collegeNameEn: NAMES['FCAI'], courseCode: 'CS 201', courseName: 'Data Structures', failureRate: 31 },
      { collegeCode: 'FCAI', collegeNameEn: NAMES['FCAI'], courseCode: 'MA 112', courseName: 'Discrete Mathematics', failureRate: 19 },
    ],
  };
}

const total = <T>(items: T[], value: (item: T) => number) => items.reduce((sum, item) => sum + value(item), 0);

describe('demo colleges: the four profiles', () => {
  it('has ALS, EDU, SCI and TH with the agreed students, levels, instructors, departments and courses', () => {
    const table = Object.fromEntries(DEMO_COLLEGE_PROFILES.map((p) => [p.collegeCode, [demoStudents(p), p.instructors, p.departments.length, p.courses, demoTermResults(p, 0).percent]]));
    expect(table).toEqual({ ALS: [412, 38, 4, 96, 84], EDU: [586, 52, 5, 124, 88], SCI: [348, 44, 4, 108, 76], TH: [271, 27, 3, 72, 81] });
  });

  for (const profile of DEMO_COLLEGE_PROFILES) {
    it(`${profile.collegeCode}: the levels add up to the students and Junior plus Senior to the departments`, () => {
      expect(ACADEMIC_LEVEL_ORDER.reduce((sum, level) => sum + profile.levels[level], 0)).toBe(demoStudents(profile));
      expect(total(profile.departments, (d) => d.count)).toBe(profile.levels.Junior + profile.levels.Senior);
      const record = mergeCollegeRecord(apiRecord(profile.collegeCode));
      expect(record.generalDivisionCount + total(record.studentsByDepartment, (d) => d.count)).toBe(record.metrics.students);
      expect(total(record.studentsByLevel, (l) => l.count)).toBe(record.metrics.students);
    });

    it(`${profile.collegeCode}: every term keeps the success rate between 70% and 92%`, () => {
      for (let position = 0; position < 12; position++) {
        const results = demoTermResults(profile, position);
        expect(results.percent).toBeGreaterThanOrEqual(70);
        expect(results.percent).toBeLessThanOrEqual(92);
        expect(results.passed + results.failed).toBe(results.assessed);
      }
    });
  }

  it('has a dean and one active admin with an ADM-<code>-0NN Login ID per college, and different numbers per college', () => {
    for (const profile of DEMO_COLLEGE_PROFILES) {
      expect(profile.admin.loginID).toMatch(new RegExp(`^ADM-${profile.collegeCode}-0\\d\\d$`));
      expect(profile.dean.nameEn).toBeTruthy();
    }
    expect(new Set(DEMO_COLLEGE_PROFILES.map((p) => demoStudents(p))).size).toBe(4);
  });
});

describe('demo colleges: Dashboard', () => {
  const merged = () => mergeDashboard(apiDashboard(), { ALS: 3, EDU: 0, SCI: 0, TH: 0 });

  it('keeps the FCAI card exactly as the API sent it and shows the four colleges as Active', () => {
    const api = apiDashboard();
    const result = mergeDashboard(api, { ALS: 3, EDU: 0, SCI: 0, TH: 0 });
    const fcai = result.colleges.find((card) => card.collegeCode === 'FCAI')!;
    expect(fcai).toBe(api.colleges.find((card) => card.collegeCode === 'FCAI'));
    expect(fcai).toEqual({ collegeCode: 'FCAI', nameEn: NAMES['FCAI'], status: 'Active', adminName: 'Sara Adel', students: 120, instructors: 9, departments: 3, successRate: 79, registrationStatus: 'Open' });
    expect(isDemoRow(fcai)).toBe(false);
    const als = result.colleges.find((card) => card.collegeCode === 'ALS')!;
    expect(als).toEqual({ collegeCode: 'ALS', nameEn: NAMES['ALS'], status: 'Active', adminName: 'Noha Fawzy', students: 412, instructors: 38, departments: 4, successRate: 84, registrationStatus: 'Open' });
    expect(isDemoRow(als)).toBe(true);
    expect(result.colleges.map((card) => card.registrationStatus)).toEqual(['Open', 'Closed', 'Open', 'Open', 'Scheduled']);
  });

  it('every total equals the sum of the cards; courses take away the API courses of the replaced colleges', () => {
    const result = merged();
    expect(result.totals.students).toBe(total(result.colleges, (c) => c.students));
    expect(result.totals.instructors).toBe(total(result.colleges, (c) => c.instructors));
    expect(result.totals.colleges).toBe(result.colleges.length);
    expect(result.totals.activeColleges).toBe(result.colleges.filter((c) => c.status === 'Active').length);
    expect(result.totals).toEqual({ colleges: 5, activeColleges: 5, students: 120 + 412 + 586 + 348 + 271, instructors: 9 + 38 + 52 + 44 + 27, courses: FCAI_COURSES + 96 + 124 + 108 + 72 });
  });

  it('removes the API Needs attention rows of the four colleges and adds none', () => {
    expect(merged().needsAttention.map((row) => row.collegeCode)).toEqual(['FCAI']);
  });

  it('a college with real students steps aside: the API card stays', () => {
    const api = apiDashboard();
    api.colleges = api.colleges.map((card) => (card.collegeCode === 'SCI' ? { ...card, students: 15, instructors: 2 } : card));
    api.totals = { ...api.totals, students: 135, instructors: 11 };
    const result = mergeDashboard(api, {});
    expect(result.colleges.find((card) => card.collegeCode === 'SCI')).toBe(api.colleges.find((card) => card.collegeCode === 'SCI'));
    expect(result.totals.students).toBe(total(result.colleges, (c) => c.students));
    expect(result.needsAttention.some((row) => row.collegeCode === 'SCI')).toBe(true);
  });
});

describe('demo colleges: Colleges, College record and College admins', () => {
  it('the list keeps FCAI and fills the four colleges; the count equals the rows', () => {
    const page = apiColleges();
    const result = mergeCollegePage(page, page.items, '');
    expect(result.items[2]).toBe(page.items[2]);
    expect(result.items.find((row) => row.collegeCode === 'EDU')).toEqual({ collegeCode: 'EDU', nameEn: NAMES['EDU'], deanName: 'Hesham Farouk', adminName: 'Mahmoud Saeed', departmentCount: 5, studentCount: 586, status: 'Active' });
    expect(result.totalCount).toBe(result.items.length);
  });

  it('a search finds a sample college by its sample dean and drops the ones that do not match', () => {
    const full = apiColleges();
    const searched = { ...full, items: [], totalCount: 0 };
    const result = mergeCollegePage(searched, full.items, 'mansour');
    expect(result.items.map((row) => row.collegeCode)).toEqual(['TH']);
    expect(result.totalCount).toBe(1);
    const byName = mergeCollegePage({ ...full, items: full.items.filter((row) => row.nameEn.includes('Science')), totalCount: 1 }, full.items, 'science');
    expect(byName.items.map((row) => row.collegeCode)).toEqual(['SCI']);
    expect(byName.totalCount).toBe(1);
  });

  it('the record has the dean, the admin, General Division first data and the term status; FCAI is untouched', () => {
    const fcai = apiRecord('FCAI');
    expect(mergeCollegeRecord(fcai)).toBe(fcai);
    const th = mergeCollegeRecord(apiRecord('TH'));
    expect(th.nameEn).toBe(NAMES['TH']);
    expect(th.status).toBe('Active');
    expect(th.deanName).toBe('Ashraf Mansour');
    expect(th.admin?.loginID).toBe('ADM-TH-013');
    expect(th.generalDivisionCount).toBe(83 + 71);
    expect(th.termStatus).toEqual({ registration: { status: 'Scheduled', daysUntilChange: 1 }, unpublishedScheduleLevels: 0, exams: { midterm: 'Draft', final: 'Draft' }, resultsAwaitingApproval: 0 });
    expect(th.successRate).toEqual({ percent: 81, assessed: 255, passed: 207, failed: 48 });
  });

  it('the admins list drops the API admins of the four colleges, adds the sample admins and follows the filters', () => {
    const colleges = apiColleges().items;
    const page = apiAdmins();
    const all = mergeAdminPage(page, colleges, {});
    expect(all.items.map((row) => row.loginID)).toEqual(['ADM-ALS-012', 'ADM-EDU-015', 'ADM-FCAI-012', 'ADM-SCI-011', 'ADM-TH-013']);
    expect(all.items[2]).toBe(page.items[1]);
    expect(all.totalCount).toBe(all.items.length);
    expect(all.items.filter((row) => isDemoRow(row)).length).toBe(4);
    expect(mergeAdminPage({ ...page, items: [], totalCount: 0 }, colleges, { collegeCode: 'SCI' }).items.map((row) => row.loginID)).toEqual(['ADM-SCI-011']);
    expect(mergeAdminPage({ ...page, items: [], totalCount: 0 }, colleges, { status: 'Inactive' }).items).toEqual([]);
    expect(mergeAdminPage({ ...page, items: [], totalCount: 0 }, colleges, { search: 'dina' }).items.map((row) => row.collegeNameEn)).toEqual([NAMES['SCI']]);
  });

  it('the sample admin record reads the API college name and the API permissions summary', () => {
    const record = demoAdminRecord(990002, apiColleges().items, PERMISSIONS)!;
    expect(record.college).toEqual({ collegeCode: 'EDU', nameEn: NAMES['EDU'], deanName: 'Hesham Farouk', students: 586, instructors: 52, departments: 5 });
    expect(record.permissions).toEqual({ enabled: 13, total: 14 });
    expect(isDemoRow(record)).toBe(true);
    const withStudents = apiColleges().items.map((row) => (row.collegeCode === 'EDU' ? { ...row, studentCount: 4 } : row));
    expect(demoAdminRecord(990002, withStudents, PERMISSIONS)).toBeNull();
    expect(demoAdminRecord(2, apiColleges().items, PERMISSIONS)).toBeNull();
  });
});

describe('demo colleges: Statistics', () => {
  it('totals equal the sums of the college rows; the levels add up to the college students', () => {
    const result = mergeStatistics(apiStatistics(), 0);
    expect(result.totals.assessed).toBe(total(result.byCollege, (c) => c.assessed));
    expect(result.totals.passed).toBe(total(result.byCollege, (c) => c.passed));
    expect(result.totals.failed).toBe(total(result.byCollege, (c) => c.failed));
    expect(result.totals.successRate).toBe(Math.round((result.totals.passed / result.totals.assessed) * 100));
    expect(total(result.byLevel, (l) => l.students)).toBe(total(result.byCollege, (c) => c.students));
    expect(result.byCollege.find((c) => c.collegeCode === 'FCAI')).toEqual(apiStatistics().byCollege[2]);
  });

  it('the newest term agrees with the Dashboard cards; another term changes the numbers; the same term gives the same numbers', () => {
    const first = mergeStatistics(apiStatistics(30), 0);
    const dashboard = mergeDashboard(apiDashboard(), {});
    for (const row of first.byCollege.filter((c) => c.collegeCode !== 'FCAI')) {
      expect(row.successRate).toBe(dashboard.colleges.find((card) => card.collegeCode === row.collegeCode)!.successRate);
    }
    const second = mergeStatistics(apiStatistics(20), 1);
    expect(second.byCollege.map((c) => c.successRate)).not.toEqual(first.byCollege.map((c) => c.successRate));
    expect(mergeStatistics(apiStatistics(20), 1)).toEqual(second);
    for (const row of second.byCollege.filter((c) => c.collegeCode !== 'FCAI')) {
      expect(row.successRate).toBeGreaterThanOrEqual(70);
      expect(row.successRate).toBeLessThanOrEqual(92);
    }
  });

  it('the failure list keeps the API rows in order and adds sample courses with their college name, at most ten', () => {
    const result = mergeStatistics(apiStatistics(), 0);
    expect(result.topFailureCourses.length).toBeLessThanOrEqual(10);
    expect(result.topFailureCourses.map((row) => row.courseCode)).toEqual(['MTH 201', 'CS 201', 'PHY 202', 'ENG 214', 'FRE 112', 'HTL 210', 'MA 112', 'PSY 201']);
    expect(result.topFailureCourses.find((row) => row.courseCode === 'HTL 210')!.collegeNameEn).toBe(NAMES['TH']);
  });
});

class FakeApi {
  readonly calls: string[] = [];
  get<T>(path: string, query?: Record<string, unknown>): Observable<T> {
    this.calls.push(path);
    if (path === '/university/dashboard') return of(apiDashboard() as T);
    if (path === '/university/colleges') return of(apiColleges() as T);
    if (path.startsWith('/university/colleges/')) return of(apiRecord(path.split('/').pop()!) as T);
    if (path === '/university/college-admins') return of(apiAdmins() as T);
    if (path === '/university/permissions') return of(PERMISSIONS as T);
    if (path === '/university/statistics') return of(apiStatistics((query?.['termID'] as number | null) ?? 30) as T);
    if (path === '/lookups/terms') return of(TERMS as T);
    throw new Error(`no answer for ${path}`);
  }
  post = () => of(null);
  put = () => of(null);
}

function service(demo: boolean) {
  const api = new FakeApi();
  TestBed.configureTestingModule({ providers: [{ provide: ApiClient, useValue: api }, { provide: DEMO_COLLEGES, useValue: demo }] });
  return { api, uni: TestBed.inject(UniversityAdminService) };
}

describe('demo colleges: the switch in UniversityAdminService', () => {
  it('off: every answer is the API answer, and a sample admin id goes to the API', async () => {
    const { api, uni } = service(false);
    expect(await firstValueFrom(uni.dashboard())).toEqual(apiDashboard());
    expect(await firstValueFrom(uni.colleges())).toEqual(apiColleges());
    expect(await firstValueFrom(uni.college('ALS'))).toEqual(apiRecord('ALS'));
    expect(await firstValueFrom(uni.admins())).toEqual(apiAdmins());
    expect(await firstValueFrom(uni.statistics())).toEqual(apiStatistics());
    expect(api.calls).toEqual(['/university/dashboard', '/university/colleges', '/university/colleges/ALS', '/university/college-admins', '/university/statistics']);
  });

  it('F9 (#16): on: the Dashboard asks only /university/dashboard, never GET /university/colleges/{code} for ALS, EDU, SCI or TH', async () => {
    const { api, uni } = service(true);
    await firstValueFrom(uni.dashboard());
    expect(api.calls).toEqual(['/university/dashboard']);
  });

  it('on: the Dashboard totals equal the cards and include the FCAI numbers as the API sent them', async () => {
    const { uni } = service(true);
    const dashboard = await firstValueFrom(uni.dashboard());
    expect(dashboard.totals.students).toBe(total(dashboard.colleges, (c) => c.students));
    expect(dashboard.totals.courses).toBe(FCAI_COURSES + 3 + 96 + 124 + 108 + 72);
    expect(dashboard.colleges.find((c) => c.collegeCode === 'FCAI')).toEqual(apiDashboard().colleges[2]);
  });

  it('on: the record, the admins, a sample admin record and the statistics of a chosen term', async () => {
    const { api, uni } = service(true);
    expect((await firstValueFrom(uni.college('SCI'))).deanName).toBe('Tarek El-Gamal');
    const admins = await firstValueFrom(uni.admins({ status: 'Active' }));
    expect(admins.items.some((row) => uni.isSample(row))).toBe(true);
    api.calls.length = 0;
    const record = await firstValueFrom(uni.admin('990004'));
    expect(record.loginID).toBe('ADM-TH-013');
    expect(api.calls).not.toContain('/university/college-admins/990004');
    const stats = await firstValueFrom(uni.statistics(20));
    expect(stats.byCollege.find((c) => c.collegeCode === 'ALS')!.successRate).toBe(demoTermResults(DEMO_COLLEGE_PROFILES[0], 1).percent);
  });
});
