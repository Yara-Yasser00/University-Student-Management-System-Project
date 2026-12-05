import { AcademicLevel, EntityStatus, PublicationStatus, RegistrationStatus, TermName } from './enums';
import { PermissionKey } from './permission-keys';

export const UniversityAttentionType = {
  CollegeWithoutAdmin: 'CollegeWithoutAdmin',
  ResultsAwaitingApproval: 'ResultsAwaitingApproval',
  SchedulesUnpublished: 'SchedulesUnpublished',
  CollegeDeactivated: 'CollegeDeactivated',
} as const;
export type UniversityAttentionType = (typeof UniversityAttentionType)[keyof typeof UniversityAttentionType];

export interface UniversityCollegeCard {
  collegeCode: string;
  nameEn: string;
  status: EntityStatus;
  adminName: string | null;
  students: number;
  instructors: number;
  departments: number;
  successRate: number | null;
  registrationStatus: RegistrationStatus | null;
}

export interface UniversityDashboard {
  admin: { nameEn: string };
  term: { academicYear: string; termName: TermName };
  totals: { colleges: number; activeColleges: number; students: number; instructors: number; courses: number };
  colleges: UniversityCollegeCard[];
  needsAttention: { type: UniversityAttentionType; collegeCode: string | null; count: number | null; message: string }[];
}

export interface UniversityCollegeRecord {
  collegeCode: string;
  nameEn: string;
  nameAr: string;
  establishedYear: number;
  status: EntityStatus;
  deanStaffID: number | null;
  deanName: string | null;
  admin: { adminID: number; loginID: string; nameEn: string; email: string; mobile: string } | null;
  metrics: { students: number; instructors: number; courses: number; departments: number };
  generalDivisionCount: number;
  studentsByDepartment: { departmentID: number; name: string; count: number }[];
  studentsByLevel: { level: AcademicLevel; count: number }[];
  termStatus: {
    registration: { status: RegistrationStatus; daysUntilChange: number | null } | null;
    unpublishedScheduleLevels: number;
    exams: { midterm: PublicationStatus | null; final: PublicationStatus | null };
    resultsAwaitingApproval: number;
  };
  successRate: { percent: number; assessed: number; passed: number; failed: number } | null;
}

export interface UniversityCollegeRow {
  collegeCode: string;
  nameEn: string;
  deanName: string | null;
  adminName: string | null;
  departmentCount: number;
  studentCount: number;
  status: EntityStatus;
}

export interface UniversityCollegeCreate {
  collegeCode: string;
  nameEn: string;
  nameAr: string;
  establishedYear: number | null;
  adminID: number | null;
}

export interface UniversityCollegeUpdate {
  nameEn: string;
  nameAr: string;
  establishedYear: number | null;
  deanStaffID: number | null;
  adminID: number | null;
}

export interface DeanLookup {
  staffID: number;
  nameEn: string;
}

export interface CollegeAdminRow {
  adminID: number;
  loginID: string;
  nameEn: string;
  collegeCode: string;
  collegeNameEn: string;
  email: string;
  mobile: string;
  lastSignInAt: string | null;
  status: EntityStatus;
}

export interface CollegeAdminQuery {
  search?: string;
  collegeCode?: string;
  status?: EntityStatus | '';
}

export const AdminActivityType = {
  ResultsApproved: 'ResultsApproved',
  ResultsPublished: 'ResultsPublished',
  GradeCorrected: 'GradeCorrected',
} as const;
export type AdminActivityType = (typeof AdminActivityType)[keyof typeof AdminActivityType];

export interface CollegeAdminRecord {
  adminID: number;
  loginID: string;
  nameEn: string;
  nameAr: string;
  email: string;
  mobile: string;
  status: EntityStatus;
  createdAt: string;
  lastSignInAt: string | null;
  college: { collegeCode: string; nameEn: string; deanName: string | null; students: number; instructors: number; departments: number };
  permissions: { enabled: number; total: number };
  recentActivity: { type: AdminActivityType; courseCode: string; occurredAt: string }[];
}

export interface CollegeAdminUpdate {
  nameEn: string;
  nameAr: string;
  mobile: string;
  collegeCode: string;
}

export interface CollegeAdminCreate extends CollegeAdminUpdate {
  nationalID: string;
}

export interface UniversityAdminProfile {
  role: 'UniversityAdmin';
  loginID: string;
  nameEn: string;
  nameAr: string;
  email: string;
  gender: string;
  nationality: string | null;
  nationalIDMasked: string;
  mobile: string;
  emergencyName: string | null;
  emergencyPhone: string | null;
  status: EntityStatus;
  createdAt: string;
}

export interface UniversityStatistics {
  term: { termID: number; academicYear: string; termName: TermName };
  totals: { assessed: number; passed: number; failed: number; successRate: number };
  byCollege: { collegeCode: string; collegeNameEn: string; students: number; assessed: number; passed: number; failed: number; successRate: number }[];
  byLevel: { level: AcademicLevel; students: number; successRate: number }[];
  topFailureCourses: { collegeCode: string; collegeNameEn: string; courseCode: string; courseName: string; failureRate: number }[];
}

export type PermissionRole = 'Student' | 'Instructor' | 'CollegeAdmin';

export interface PermissionRow {
  permissionKey: PermissionKey;
  role: PermissionRole;
  groupName: string;
  label: string;
  description: string | null;
  defaultOn: boolean;
  isLocked: boolean;
  isEnabled: boolean;
  requires: PermissionKey | null;
}

export interface UniversityPermissions {
  permissions: PermissionRow[];
  summary: { role: PermissionRole; enabled: number; total: number }[];
}

export interface PermissionChanges {
  changes: { permissionKey: PermissionKey; isEnabled: boolean }[];
}

export interface PermissionChangeLogItem {
  changeID: number;
  changedAt: string;
  changedByName: string;
  role: PermissionRole;
  permissionKey: PermissionKey;
  permissionLabel: string;
  newIsEnabled: boolean;
}
