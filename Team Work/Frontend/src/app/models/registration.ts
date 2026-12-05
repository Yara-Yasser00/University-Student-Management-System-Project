import { AcademicLevel, ActivityType, AdvisorDecision, GroupType, RegistrationStatus, WeekDay } from './enums';

export interface CourseLecture {
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  instructorName: string;
}

export interface CourseGroup {
  groupID: number;
  groupNumber: number;
  groupType: GroupType;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  taName: string;
  seatsLeft: number;
}

export interface AvailableCourse {
  offeringID: number;
  courseCode: string;
  courseName: string;
  creditHours: number;
  level: AcademicLevel;
  activityType: ActivityType;
  lecture: CourseLecture;
  groups: CourseGroup[];
  timesFailed: number;
  isRegistered: boolean;
  enrollmentID: number | null;
}

export interface RegisteredCourse {
  enrollmentID: number;
  offeringID: number;
  courseCode: string;
  courseName: string;
  creditHours: number;
  groupID: number | null;
  groupNumber: number | null;
  groupType: GroupType | null;
}

export interface RegistrationStudent {
  loginID: string;
  nameEn: string;
  departmentName: string | null;
}

export interface RegistrationView {
  status: RegistrationStatus;
  opensAt: string | null;
  closesAt: string | null;
  creditLimit: { max: number; bandLabel: string };
  cumulativeGPA: number | null;
  level: AcademicLevel;
  totalRegisteredHours: number;
  registered: RegisteredCourse[];
  available: AvailableCourse[];
  student: RegistrationStudent;
  advisor: { name: string } | null;
}

export interface AddEnrollmentRequest {
  offeringID: number;
  groupID?: number;
}

export interface RegistrationSaveResult {
  savedAt: string;
  decision: AdvisorDecision;
}

export interface RegistrationFormCourse {
  courseCode: string;
  courseName: string;
  creditHours: number;
  lecture: { day: WeekDay; startTime: string; endTime: string };
  group: { groupNumber: number; groupType: GroupType; day: WeekDay; startTime: string; endTime: string } | null;
}

export interface RegistrationForm {
  student: {
    studentID: number;
    loginID: string;
    nameEn: string;
    level: AcademicLevel;
    collegeNameEn: string;
    departmentName: string | null;
    headOfDepartmentName: string | null;
  };
  advisor: { name: string; email: string } | null;
  cumulativeGPA: number | null;
  allowedHours: number;
  registeredHours: number;
  courses: RegistrationFormCourse[];
  decision: AdvisorDecision | null;
  advisorNote: string | null;
  savedAt: string | null;
  decidedAt: string | null;
}

export const RegistrationErrorCode = {
  CreditLimitExceeded: 'credit_limit_exceeded',
  TimeConflict: 'time_conflict',
  RegistrationClosed: 'registration_closed',
  PermissionDisabled: 'permission_disabled',
  GroupFull: 'group_full',
  AlreadyRegistered: 'already_registered',
  ValidationError: 'validation_error',
} as const;
export type RegistrationErrorCode = (typeof RegistrationErrorCode)[keyof typeof RegistrationErrorCode];
