import { AcademicLevel, AcademicStatus, AdvisorDecision, GroupType, TermName } from './enums';
import { AttendanceLevel } from './schedule-attendance';

export interface AdviseeSummary {
  studentID: number;
  loginID: string;
  nameEn: string;
  level: AcademicLevel;
  departmentName: string | null;
  cumulativeGPA: number | null;
  earnedHours: number;
  attendancePercent: number | null;
  attendanceStatus: AttendanceLevel | null;
  registered: boolean;
}

export interface AdviseeList {
  term: { academicYear: string; termName: TermName };
  requiredHours: number;
  levelCounts: Record<AcademicLevel, number>;
  advisees: AdviseeSummary[];
}

export interface AdviseeCourse {
  courseCode: string;
  courseName: string;
  creditHours: number;
  groupType: GroupType | null;
  groupNumber: number | null;
  attendancePercent: number | null;
  attendanceStatus: AttendanceLevel | null;
  deprived: boolean;
}

export interface AdviseeTerm {
  academicYear: string;
  termName: TermName;
  courses: { courseCode: string; courseName: string; creditHours: number; letter: string; passed: boolean | null }[];
  semesterGPA: number;
}

export interface AdviseeRecord {
  term: { academicYear: string; termName: TermName };
  student: {
    studentID: number;
    loginID: string;
    nameEn: string;
    level: AcademicLevel;
    departmentName: string | null;
    collegeNameEn: string;
    academicStatus: AcademicStatus;
  };
  progress: { earnedHours: number; requiredHours: number; percent: number };
  cumulativeGPA: number | null;
  registration: { registered: boolean; totalRegisteredHours: number; allowedHours: number };
  attendance: { percent: number | null; status: AttendanceLevel | null };
  currentCourses: AdviseeCourse[];
  previousTerms: AdviseeTerm[];
}

export interface AdvisorDecisionRequest {
  decision: AdvisorDecision;
  note: string | null;
}

export interface AdvisorDecisionResult {
  decision: AdvisorDecision;
  advisorNote: string | null;
  decidedAt: string | null;
}
