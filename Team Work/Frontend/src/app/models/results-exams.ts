import { AcademicLevel, AcademicStatus, ExamType, TermName } from './enums';

export interface GradeScaleRow {
  letter: string;
  minTotal: number;
  gradePoints: number;
}

export interface ResultCourse {
  offeringID: number;
  courseCode: string;
  courseName: string;
  creditHours: number;
  totalScore: number;
  letter: string;
  passed: boolean | null;
}

export interface ResultTerm {
  termID: number;
  academicYear: string;
  termName: TermName;
  published: boolean;
  courses: ResultCourse[];
  registeredHours: number | null;
  earnedHours: number | null;
  semesterGPA: number | null;
  cumulativeGPA: number | null;
}

export interface StudentResults {
  student: {
    loginID: string;
    nameEn: string;
    departmentName: string | null;
    level: AcademicLevel;
    academicStatus: AcademicStatus;
  };
  terms: ResultTerm[];
  gradeScale: GradeScaleRow[];
}

export interface ExamItem {
  examID: number;
  offeringID: number;
  courseCode: string;
  courseName: string;
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  committeeName: string;
  roomCode: string;
  seatNumber: string | null;
  completed: boolean;
  deprived: boolean;
}

export interface StudentExams {
  student: { loginID: string; nameEn: string };
  exams: ExamItem[];
}
