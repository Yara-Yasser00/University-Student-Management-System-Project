import { AcademicLevel, AdminActivityType, PublicationStatus, RegistrationStatus } from '../../models';

export interface DemoTermResults {
  assessed: number;
  passed: number;
}

export interface DemoCollegeProfile {
  collegeCode: string;
  dean: { staffID: number; nameEn: string };
  admin: {
    adminID: number;
    loginID: string;
    nameEn: string;
    nameAr: string;
    email: string;
    mobile: string;
    createdAt: string;
    lastSignInAt: string;
    recentActivity: { type: AdminActivityType; courseCode: string; occurredAt: string }[];
  };
  instructors: number;
  courses: number;
  levels: Record<AcademicLevel, number>;
  departments: { departmentID: number; name: string; count: number }[];
  registration: { status: RegistrationStatus; daysUntilChange: number | null };
  exams: { midterm: PublicationStatus; final: PublicationStatus };
  terms: DemoTermResults[];
  failureCourses: { courseCode: string; courseName: string; failureRate: number }[];
}

export const FAILURE_SHIFT: readonly number[] = [0, 2, -1, 3, 1, -2];

export const LEVEL_RATE_SHIFT: Record<AcademicLevel, number> = { Freshman: -3, Sophomore: -1, Junior: 1, Senior: 3 };

export const DEMO_COLLEGE_PROFILES: readonly DemoCollegeProfile[] = [
  {
    collegeCode: 'ALS',
    dean: { staffID: 990101, nameEn: 'Samia Abdel Aziz' },
    admin: {
      adminID: 990001,
      loginID: 'ADM-ALS-012',
      nameEn: 'Noha Fawzy',
      nameAr: 'نهى فوزي',
      email: 'noha.fawzy@hurghada.edu',
      mobile: '+20 101 732 4486',
      createdAt: '2024-09-01T08:00:00Z',
      lastSignInAt: '2026-12-03T07:40:00Z',
      recentActivity: [
        { type: 'ResultsPublished', courseCode: 'ENG 214', occurredAt: '2026-11-26T10:15:00Z' },
        { type: 'ResultsApproved', courseCode: 'FRE 112', occurredAt: '2026-11-24T12:30:00Z' },
        { type: 'GradeCorrected', courseCode: 'GER 101', occurredAt: '2026-11-19T09:05:00Z' },
      ],
    },
    instructors: 38,
    courses: 96,
    levels: { Freshman: 118, Sophomore: 109, Junior: 98, Senior: 87 },
    departments: [
      { departmentID: 990111, name: 'English Language and Literature', count: 62 },
      { departmentID: 990112, name: 'French Language', count: 44 },
      { departmentID: 990113, name: 'German Language', count: 41 },
      { departmentID: 990114, name: 'Italian Language', count: 38 },
    ],
    registration: { status: 'Open', daysUntilChange: 8 },
    exams: { midterm: 'Published', final: 'Published' },
    terms: [
      { assessed: 387, passed: 325 },
      { assessed: 371, passed: 304 },
      { assessed: 366, passed: 315 },
      { assessed: 352, passed: 282 },
      { assessed: 345, passed: 286 },
      { assessed: 338, passed: 287 },
    ],
    failureCourses: [
      { courseCode: 'ENG 214', courseName: 'Translation II', failureRate: 27 },
      { courseCode: 'FRE 112', courseName: 'French Grammar I', failureRate: 22 },
    ],
  },
  {
    collegeCode: 'EDU',
    dean: { staffID: 990201, nameEn: 'Hesham Farouk' },
    admin: {
      adminID: 990002,
      loginID: 'ADM-EDU-015',
      nameEn: 'Mahmoud Saeed',
      nameAr: 'محمود سعيد',
      email: 'mahmoud.saeed@hurghada.edu',
      mobile: '+20 100 284 9153',
      createdAt: '2023-02-12T08:00:00Z',
      lastSignInAt: '2026-12-02T11:20:00Z',
      recentActivity: [
        { type: 'ResultsApproved', courseCode: 'EDU 305', occurredAt: '2026-11-27T13:45:00Z' },
        { type: 'ResultsPublished', courseCode: 'PSY 201', occurredAt: '2026-11-25T08:50:00Z' },
        { type: 'ResultsPublished', courseCode: 'CUR 210', occurredAt: '2026-11-20T10:10:00Z' },
        { type: 'GradeCorrected', courseCode: 'EDT 220', occurredAt: '2026-11-16T14:25:00Z' },
      ],
    },
    instructors: 52,
    courses: 124,
    levels: { Freshman: 171, Sophomore: 158, Junior: 134, Senior: 123 },
    departments: [
      { departmentID: 990211, name: 'Curriculum and Instruction', count: 68 },
      { departmentID: 990212, name: 'Educational Psychology', count: 52 },
      { departmentID: 990213, name: 'Foundations of Education', count: 47 },
      { departmentID: 990214, name: 'Educational Technology', count: 49 },
      { departmentID: 990215, name: 'Early Childhood Education', count: 41 },
    ],
    registration: { status: 'Closed', daysUntilChange: null },
    exams: { midterm: 'Published', final: 'Published' },
    terms: [
      { assessed: 551, passed: 485 },
      { assessed: 538, passed: 484 },
      { assessed: 520, passed: 447 },
      { assessed: 509, passed: 463 },
      { assessed: 497, passed: 432 },
      { assessed: 486, passed: 433 },
    ],
    failureCourses: [{ courseCode: 'PSY 201', courseName: 'Educational Psychology', failureRate: 18 }],
  },
  {
    collegeCode: 'SCI',
    dean: { staffID: 990301, nameEn: 'Tarek El-Gamal' },
    admin: {
      adminID: 990003,
      loginID: 'ADM-SCI-011',
      nameEn: 'Dina Ramadan',
      nameAr: 'دينا رمضان',
      email: 'dina.ramadan@hurghada.edu',
      mobile: '+20 106 518 7724',
      createdAt: '2024-01-15T08:00:00Z',
      lastSignInAt: '2026-11-30T09:35:00Z',
      recentActivity: [
        { type: 'ResultsApproved', courseCode: 'MTH 201', occurredAt: '2026-11-23T11:00:00Z' },
        { type: 'GradeCorrected', courseCode: 'PHY 202', occurredAt: '2026-11-18T15:40:00Z' },
      ],
    },
    instructors: 44,
    courses: 108,
    levels: { Freshman: 104, Sophomore: 92, Junior: 83, Senior: 69 },
    departments: [
      { departmentID: 990311, name: 'Mathematics', count: 41 },
      { departmentID: 990312, name: 'Physics', count: 34 },
      { departmentID: 990313, name: 'Chemistry', count: 43 },
      { departmentID: 990314, name: 'Geology', count: 34 },
    ],
    registration: { status: 'Open', daysUntilChange: 7 },
    exams: { midterm: 'Published', final: 'Draft' },
    terms: [
      { assessed: 327, passed: 249 },
      { assessed: 318, passed: 232 },
      { assessed: 309, passed: 241 },
      { assessed: 301, passed: 214 },
      { assessed: 296, passed: 222 },
      { assessed: 288, passed: 222 },
    ],
    failureCourses: [
      { courseCode: 'MTH 201', courseName: 'Calculus III', failureRate: 34 },
      { courseCode: 'PHY 202', courseName: 'Electromagnetism', failureRate: 29 },
    ],
  },
  {
    collegeCode: 'TH',
    dean: { staffID: 990401, nameEn: 'Ashraf Mansour' },
    admin: {
      adminID: 990004,
      loginID: 'ADM-TH-013',
      nameEn: 'Karim Lotfy',
      nameAr: 'كريم لطفي',
      email: 'karim.lotfy@hurghada.edu',
      mobile: '+20 122 409 6638',
      createdAt: '2025-03-03T08:00:00Z',
      lastSignInAt: '2026-12-01T13:10:00Z',
      recentActivity: [
        { type: 'ResultsPublished', courseCode: 'HTL 210', occurredAt: '2026-11-21T09:30:00Z' },
        { type: 'ResultsApproved', courseCode: 'TRS 105', occurredAt: '2026-11-17T12:15:00Z' },
      ],
    },
    instructors: 27,
    courses: 72,
    levels: { Freshman: 83, Sophomore: 71, Junior: 64, Senior: 53 },
    departments: [
      { departmentID: 990411, name: 'Tourism Studies', count: 46 },
      { departmentID: 990412, name: 'Hotel Management', count: 44 },
      { departmentID: 990413, name: 'Tourist Guidance', count: 27 },
    ],
    registration: { status: 'Scheduled', daysUntilChange: 1 },
    exams: { midterm: 'Draft', final: 'Draft' },
    terms: [
      { assessed: 255, passed: 207 },
      { assessed: 249, passed: 197 },
      { assessed: 241, passed: 200 },
      { assessed: 236, passed: 182 },
      { assessed: 230, passed: 184 },
      { assessed: 224, passed: 184 },
    ],
    failureCourses: [{ courseCode: 'HTL 210', courseName: 'Front Office Operations', failureRate: 21 }],
  },
];
