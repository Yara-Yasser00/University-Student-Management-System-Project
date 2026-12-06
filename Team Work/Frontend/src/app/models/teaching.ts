import { AcademicLevel, AcademicRank, AttendanceStatus, GroupType, ResultStatus, TermName, WeekDay } from './enums';
import { AttendanceLevel } from './schedule-attendance';
import { GradeScaleRow } from './results-exams';

export interface TeachingTerm {
  academicYear: string;
  termName: TermName;
}

export interface TeachingSlot {
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
}

export interface InstructorCourseSummary {
  offeringID: number;
  courseCode: string;
  courseName: string;
  creditHours: number;
  level: AcademicLevel;
  departmentName: string | null;
  enrolledCount: number;
  attendancePercent: number | null;
  lecture: TeachingSlot;
  groupType: GroupType | null;
  groupCount: number;
  assistantName: string | null;
}

export interface InstructorCourseList {
  term: TeachingTerm;
  courses: InstructorCourseSummary[];
}

export interface CourseDetailsGroup {
  groupNumber: number;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  assistantName: string;
  studentCount: number;
}

export interface CourseRosterStudent {
  studentID: number;
  loginID: string;
  nameEn: string;
  level: AcademicLevel;
  departmentName: string | null;
  groupNumber: number | null;
  cumulativeGPA: number | null;
  attendancePercent: number | null;
  attendanceStatus: AttendanceLevel | null;
  deprived: boolean;
}

export interface InstructorCourseDetails {
  term: TeachingTerm;
  course: { offeringID: number; courseCode: string; courseName: string; creditHours: number; level: AcademicLevel; departmentName: string | null };
  lecture: TeachingSlot & { instructorName: string };
  groupType: GroupType | null;
  groups: CourseDetailsGroup[];
  enrolledCount: number;
  students: CourseRosterStudent[];
}

export interface InstructorScheduleLecture {
  offeringID: number;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
}

export interface InstructorScheduleView {
  term: TeachingTerm;
  instructor: { nameEn: string; loginID: string; departmentName: string; academicRank: AcademicRank };
  lectures: InstructorScheduleLecture[];
}

export interface AttendanceCourseGroup {
  groupID: number;
  groupNumber: number;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
}

export interface AttendanceCourseOption {
  offeringID: number;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
  lecture: TeachingSlot;
  groupType: GroupType | null;
  groups: AttendanceCourseGroup[];
  resultStatus?: ResultStatus;
}

export interface InstructorAttendanceCourses {
  term: TeachingTerm;
  courses: AttendanceCourseOption[];
}

export const SessionState = { Completed: 'Completed', Current: 'Current', Upcoming: 'Upcoming' } as const;
export type SessionState = (typeof SessionState)[keyof typeof SessionState];

export interface ClassSession {
  sessionID: number;
  sessionNumber: number;
  date: string;
  state: SessionState;
}

export interface ClassSessionList {
  sessions: ClassSession[];
}

export interface SessionRosterStudent {
  enrollmentID: number;
  studentID: number;
  loginID: string;
  nameEn: string;
  groupNumber: number | null;
  status: AttendanceStatus | null;
}

export interface SessionRoster {
  session: ClassSession & { activityType: 'Lecture' | GroupType; groupNumber: number | null };
  students: SessionRosterStudent[];
}

export interface SaveAttendanceRequest {
  records: { enrollmentID: number; status: AttendanceStatus }[];
}

export const GradebookStatus = ResultStatus;
export type GradebookStatus = ResultStatus;

export const GRADE_KEYS = ['attendance', 'practical', 'midterm', 'oral', 'final'] as const;
export type GradeKey = (typeof GRADE_KEYS)[number];

export type GradeLimits = Record<GradeKey, number>;

export function usedGradeKeys(limits: GradeLimits): GradeKey[] {
  return GRADE_KEYS.filter((key) => limits[key] > 0);
}

export type GradeMarks = Record<GradeKey, number | null>;

export interface GradebookStudent {
  enrollmentID: number;
  studentID: number;
  loginID: string;
  nameEn: string;
  groupNumber: number | null;
  marks: GradeMarks;
  letter: string | null;
  passed: boolean | null;
  deprived: boolean;
}

export interface Gradebook {
  term: TeachingTerm;
  course: { offeringID: number; courseCode: string; courseName: string; level: AcademicLevel };
  status: GradebookStatus;
  returnReason: string | null;
  groupType: GroupType | null;
  groups: { groupNumber: number }[];
  limits: GradeLimits;
  gradeScale: GradeScaleRow[];
  students: GradebookStudent[];
}

export interface SaveGradebookRequest {
  marks: ({ enrollmentID: number } & GradeMarks)[];
}

export interface SubmitGradebookResult {
  status: GradebookStatus;
}
