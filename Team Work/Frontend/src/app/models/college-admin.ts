import { AcademicLevel, AcademicRank, ActivityType, EntityStatus, ExamType, GradeComponent, GroupType, ManualOverride, PublicationStatus, RegistrationStatus, ResultStatus, RoomType, TermName, WeekDay } from './enums';
import { GradeLimits } from './teaching';

export const AttentionType = {
  ResultsAwaitingApproval: 'ResultsAwaitingApproval',
  ExamConflicts: 'ExamConflicts',
  RegistrationStatus: 'RegistrationStatus',
  SchedulesUnpublished: 'SchedulesUnpublished',
} as const;
export type AttentionType = (typeof AttentionType)[keyof typeof AttentionType];

export interface CollegeRegistrationCard {
  status: RegistrationStatus;
  manualOverride: ManualOverride;
  daysUntilChange: number | null;
}

export interface CollegeDashboard {
  college: { collegeCode: string; nameEn: string; deanName: string | null };
  admin: { nameEn: string };
  term: { academicYear: string; termName: TermName };
  registration: CollegeRegistrationCard;
  metrics: { students: number; instructors: number; courses: number; offeredCourses: number; departments: number };
  studentsByLevel: { level: AcademicLevel; count: number; minCredits: number }[];
  studentsByDepartment: { departmentID: number | null; departmentName: string | null; count: number }[];
  needsAttention: { type: AttentionType; count: number | null; message: string }[];
  successRate: { percent: number; passed: number; failed: number; courseCount: number } | null;
}

export interface CollegeAdminProfile {
  role: 'CollegeAdmin';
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
  collegeCode: string;
  collegeNameEn: string;
  appointedAt: string | null;
  status: EntityStatus;
}

export interface AdminContactUpdate {
  mobile: string;
  emergencyName: string | null;
  emergencyPhone: string | null;
}

export interface CollegeStudentRow {
  studentID: number;
  loginID: string;
  nameEn: string;
  departmentID: number | null;
  departmentName: string | null;
  level: AcademicLevel;
  advisorStaffID: number | null;
  advisorName: string | null;
  cumulativeGPA: number | null;
  earnedCredits: number;
  status: EntityStatus;
}

export interface CollegeStudentQuery {
  search?: string;
  level?: AcademicLevel | '';
  departmentID?: number | null;
  general?: boolean;
  status?: EntityStatus | '';
  page: number;
  pageSize: number;
}

export interface CollegeStudentCourse {
  courseCode: string;
  courseName: string;
  instructorName: string;
  lectureDay: WeekDay;
  lectureStart: string;
  lectureEnd: string;
  creditHours: number;
}

export interface CollegeStudentRecord {
  studentID: number;
  loginID: string;
  nameEn: string;
  nameAr: string;
  email: string;
  mobile: string;
  gender: string;
  nationality: string | null;
  dateOfBirth: string | null;
  nationalIDMasked: string;
  collegeCode: string;
  departmentID: number | null;
  departmentName: string | null;
  level: AcademicLevel;
  advisorStaffID: number | null;
  advisorName: string | null;
  status: EntityStatus;
  cumulativeGPA: number | null;
  earnedCredits: number;
  graduationCredits: number;
  registeredHours: number;
  currentCourses: CollegeStudentCourse[];
  guardianName: string;
  guardianOccupation: string | null;
  guardianMobile: string;
  city: string;
  certificateType: string;
  schoolName: string;
  graduationYear: number;
  previousScore: number;
}

export interface CollegeStudentUpdate {
  nameEn: string;
  nameAr: string;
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
  graduationYear: number | null;
  previousScore: number | null;
}

export interface CollegeStudentCreate extends CollegeStudentUpdate {
  nationalID: string;
}

export type Created<T> = T & { loginID: string; email: string; temporaryPassword: string };

export interface InstructorLookup {
  staffID: number;
  loginID: string;
  nameEn: string;
  departmentID: number;
  departmentName: string;
}

export interface CollegeDepartmentOption {
  departmentID: number;
  code: string;
  name: string;
  headStaffID: number | null;
  status: EntityStatus;
}

export interface CollegeInstructorRow {
  staffID: number;
  loginID: string;
  nameEn: string;
  departmentID: number;
  departmentName: string;
  academicRank: AcademicRank;
  courses: { courseCode: string }[];
  adviseeCount: number;
  status: EntityStatus;
}

export interface CollegeInstructorRecord {
  staffID: number;
  loginID: string;
  nameEn: string;
  nameAr: string;
  email: string;
  mobile: string;
  departmentID: number;
  departmentName: string;
  academicRank: AcademicRank;
  specialization: string | null;
  status: EntityStatus;
  metrics: { courseCount: number; teachingHours: number; adviseeCount: number; groupCount: number };
  teachingLoad: {
    offeringID: number;
    courseCode: string;
    courseName: string;
    level: AcademicLevel;
    lectureDay: WeekDay;
    lectureStart: string;
    lectureEnd: string;
    roomCode: string;
    groupCount: number;
  }[];
  advisees: { studentID: number; loginID: string; nameEn: string; level: AcademicLevel; departmentName: string | null; cumulativeGPA: number | null }[];
}

export interface CollegeInstructorUpdate {
  nameEn: string;
  nameAr: string;
  mobile: string;
  departmentID: number | null;
  academicRank: AcademicRank;
  specialization: string | null;
}

export interface CollegeInstructorCreate extends CollegeInstructorUpdate {
  nationalID: string;
}

export const INSTRUCTOR_FORM_RANKS: readonly AcademicRank[] = [AcademicRank.Professor, AcademicRank.AssociateProfessor, AcademicRank.Lecturer];

export const GENERAL_COURSES_CODE = 'GENERAL';

export interface CollegeDepartmentRow {
  departmentID: number;
  code: string;
  name: string;
  headStaffID: number | null;
  headName: string | null;
  studentCount: number;
  courseCount: number;
  instructorCount: number;
  status: EntityStatus;
}

export interface CollegeDepartmentRecord {
  departmentID: number;
  code: string;
  name: string;
  headStaffID: number | null;
  headName: string | null;
  status: EntityStatus;
  metrics: { students: number; courses: number; instructors: number };
  studentsByLevel: { level: AcademicLevel; count: number }[];
  instructors: { staffID: number; loginID: string; nameEn: string; academicRank: AcademicRank }[];
  courses: { courseID: number; code: string; name: string; level: AcademicLevel; creditHours: number; activityType: ActivityType }[];
}

export interface CollegeDepartmentCreate {
  code: string;
  name: string;
  headStaffID: null;
}

export interface CollegeDepartmentUpdate {
  name: string;
  headStaffID: number | null;
}

export interface CollegeCourseSummary {
  general: { courseCount: number; activeCount: number };
  departments: { departmentID: number; code: string; name: string; headName: string | null; status: EntityStatus; courseCount: number; activeCount: number; studentCount: number }[];
}

export interface CourseRef {
  courseID: number;
  code: string;
  name: string;
}

export interface CollegeCourseRow {
  courseID: number;
  code: string;
  name: string;
  level: AcademicLevel;
  creditHours: number;
  activityType: ActivityType;
  prerequisite: CourseRef | null;
  departments: { departmentID: number; code: string }[];
  isShared: boolean;
  status: EntityStatus;
}

export interface CollegeCourseQuery {
  search?: string;
  level?: AcademicLevel | '';
}

export interface CollegeCourseGroup {
  groupNumber: number;
  groupType: GroupType;
  taName: string;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  seatCapacity: number;
}

export interface CollegeCourseRecord {
  courseID: number;
  code: string;
  name: string;
  level: AcademicLevel;
  creditHours: number;
  activityType: ActivityType;
  status: EntityStatus;
  prerequisite: CourseRef | null;
  departments: { departmentID: number; code: string; name: string }[];
  enrolledCount: number;
  lastTermSuccessRate: number | null;
  thisTerm: null | {
    offeringID: number;
    instructorName: string;
    lecture: { day: WeekDay; startTime: string; endTime: string; roomCode: string };
    groups: CollegeCourseGroup[];
  };
}

export interface CollegeCourseWrite {
  code: string;
  name: string;
  level: AcademicLevel;
  creditHours: number;
  activityType: ActivityType;
  prerequisiteCourseID: number | null;
  departmentIDs: number[];
}

export interface CourseLookup {
  courseID: number;
  code: string;
  name: string;
  level: AcademicLevel;
  status: EntityStatus;
}

export interface RoomLookup {
  roomCode: string;
  building: string;
  type: RoomType;
  capacity: number;
  collegeCode: string | null;
}

export interface TeachingAssistantLookup {
  staffID: number;
  nameEn: string;
  departmentID: number;
}

export interface ScheduleGroup {
  groupID: number;
  groupNumber: number;
  groupType: GroupType;
  taStaffID: number;
  taName: string;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  seatCapacity: number;
}

export interface ScheduleOffering {
  offeringID: number;
  instructorStaffID: number;
  instructorName: string;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  groups: ScheduleGroup[];
}

export interface ScheduleCourse {
  courseID: number;
  courseCode: string;
  courseName: string;
  creditHours: number;
  activityType: ActivityType;
  departmentIDs: number[];
  offering: ScheduleOffering | null;
}

export interface ScheduleBooking {
  kind: 'Lecture' | GroupType;
  courseCode: string;
  level: AcademicLevel;
  departmentIDs: number[];
  groupNumber: number | null;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  staffID: number;
}

export function sameLevelCoursesClash(a: readonly number[], b: readonly number[]): boolean {
  return a.length === 0 || b.length === 0 || a.some((id) => b.includes(id));
}

export interface CollegeSchedule {
  term: { academicYear: string; termName: TermName };
  level: AcademicLevel;
  status: PublicationStatus;
  levelStatuses: { level: AcademicLevel; status: PublicationStatus }[];
  courses: ScheduleCourse[];
  bookings: ScheduleBooking[];
}

export interface ScheduleOfferingCreate {
  courseID: number;
  instructorStaffID: number;
  lectureDay: WeekDay;
  lectureStart: string;
  lectureRoomCode: string;
}

export type ScheduleOfferingUpdate = Omit<ScheduleOfferingCreate, 'courseID'>;

export interface ScheduleGroupUpdate {
  taStaffID: number;
  day: WeekDay;
  startTime: string;
  roomCode: string;
  seatCapacity: number;
}

export interface ScheduleGroupCreate extends ScheduleGroupUpdate {
  offeringID: number;
}

export interface SchedulePublished {
  status: PublicationStatus;
  publishedAt: string;
}

export interface CollegeRegistrationPeriod {
  term: { academicYear: string; termName: TermName };
  opensAt: string | null;
  closesAt: string | null;
  manualOverride: ManualOverride;
  status: RegistrationStatus;
  daysUntilChange: number | null;
  progress: { level: AcademicLevel; registered: number; total: number }[];
}

export interface RegistrationPeriodUpdate {
  opensAt: string | null;
  closesAt: string | null;
}

export interface LevelProgressionRules {
  sophomoreCredits: number;
  juniorCredits: number;
  seniorCredits: number;
  graduationCredits: number;
}

export interface CreditLoadRule {
  ruleID: number;
  minGpa: number;
  maxGpa: number;
  maxCreditHours: number;
}

export interface AttendanceRules {
  warningPercent: number;
  deprivationPercent: number;
}

export interface CollegeRules {
  levelProgression: LevelProgressionRules;
  creditLoad: CreditLoadRule[];
  attendance: AttendanceRules;
}

export interface CollegeRulesUpdate {
  levelProgression?: LevelProgressionRules;
  creditLoad?: { ruleID: number; maxCreditHours: number }[];
  attendance?: AttendanceRules;
}

export interface ExamConflict {
  type: 'room' | 'level' | 'capacity' | 'head';
  first: string;
  second: string | null;
  date: string;
  from: string;
  to: string;
  message: string;
}

export interface CollegeExam {
  examID: number;
  offeringID: number;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
  examDate: string;
  startTime: string;
  endTime: string;
  roomCode: string;
  roomCapacity: number;
  registeredCount: number;
  committeeName: string;
  headStaffID: number;
  headName: string;
  seatsAssigned: boolean;
  completed?: boolean;
}

export interface CollegeExams {
  term: { academicYear: string; termName: TermName };
  type: ExamType;
  status: PublicationStatus;
  statuses: Record<ExamType, PublicationStatus>;
  exams: CollegeExam[];
  conflicts: ExamConflict[];
}

export interface CollegeExamUpdate {
  examDate: string;
  startTime: string;
  endTime: string;
  roomCode: string;
  committeeName: string;
  headStaffID: number;
}

export interface CollegeExamCreate extends CollegeExamUpdate {
  offeringID: number;
  examType: ExamType;
}

export interface OfferingLookup {
  offeringID: number;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
}

export interface ExamSeatsAssigned {
  assignedCount: number;
}

export interface ExamsPublished {
  status: PublicationStatus;
  publishedAt: string;
}

export interface CollegeResultRow {
  offeringID: number;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
  instructorName: string;
  studentCount: number;
  passRate: number | null;
  status: ResultStatus;
}

export interface CollegeResults {
  term: { academicYear: string; termName: TermName };
  counts: { draft: number; submitted: number; approved: number; returned: number; published: number };
  items: CollegeResultRow[];
}

export interface ResultMarks {
  attendance: number | null;
  practical: number | null;
  midterm: number | null;
  oral: number | null;
  final: number | null;
}

export const ResultOutcome = { Passed: 'Passed', Failed: 'Failed' } as const;
export type ResultOutcome = (typeof ResultOutcome)[keyof typeof ResultOutcome];

export interface CollegeResultStudent {
  enrollmentID: number;
  studentID: number;
  loginID: string;
  nameEn: string;
  marks: ResultMarks;
  total: number | null;
  letter: string | null;
  result: ResultOutcome | null;
  deprived: boolean;
}

export interface GradeCorrectionRow {
  correctionID: number;
  studentNameEn: string;
  component: GradeComponent;
  oldMark: number | null;
  newMark: number;
  reason: string;
  correctedByName: string;
  correctedAt: string;
}

export interface CollegeResultDetail {
  term: { academicYear: string; termName: TermName };
  course: { offeringID: number; courseCode: string; courseName: string; level: AcademicLevel; creditHours: number };
  instructorName: string;
  status: ResultStatus;
  returnReason: string | null;
  limits: GradeLimits;
  summary: { passed: number; failed: number; successRate: number; incomplete: number };
  students: CollegeResultStudent[];
  corrections: GradeCorrectionRow[];
}

export interface GradeCorrectionRequest {
  enrollmentID: number;
  reason: string;
  changes: { component: GradeComponent; newMark: number }[];
}

export interface StatisticsOutcome {
  assessed: number;
  passed: number;
  failed: number;
  successRate: number;
}

export interface CollegeStatistics {
  term: { termID: number; academicYear: string; termName: TermName };
  assessedTotal: number;
  byDivision: (StatisticsOutcome & { departmentID: number | null; departmentName: string | null })[];
  byLevel: (StatisticsOutcome & { level: AcademicLevel })[];
  topFailureCourses: { courseID: number; courseCode: string; courseName: string; level: AcademicLevel; failureRate: number }[];
}

export interface TermLookup {
  termID: number;
  academicYear: string;
  termName: TermName;
  isCurrent: boolean;
}
