import { AcademicLevel, TermName } from './enums';

export interface TranscriptCourse {
  courseCode: string;
  courseName: string;
  creditHours: number;
  letter: string;
  passed: boolean | null;
}

export interface TranscriptTerm {
  termID: number;
  academicYear: string;
  termName: TermName;
  courses: TranscriptCourse[];
  semesterGPA: number;
  cumulativeGPA: number;
}

export interface StudentTranscript {
  student: {
    loginID: string;
    nameEn: string;
    nationalIDMasked: string;
    collegeName: string;
    departmentName: string | null;
    level: AcademicLevel;
    enrollmentDate: string;
  };
  issuedOn: string;
  terms: TranscriptTerm[];
  cumulativeGPA: number | null;
  totalEarnedHours: number;
}
